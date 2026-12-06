import type { Env } from '../../../lib/types';
import { errorResponse, extractValidatedPhoto, jsonResponse } from '../../../lib/security';
import {
  authenticateRoomMember,
  csrfHeadersValid,
  roomPhotoKey,
  toRoomDTO,
  type RoomRow,
} from '../../../lib/roomSecurity';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;
  if (auth.role !== 'partner' || auth.row.join_status !== 'approved') {
    return errorResponse('FORBIDDEN', 'Only an approved partner can add a photo.', 403);
  }
  if (!csrfHeadersValid(request, auth.row.room_id)) {
    return errorResponse('CSRF_INVALID', 'Refresh the room before trying again.', 403);
  }
  if (auth.row.status !== 'partner_joined') {
    return errorResponse('ALREADY_COMPLETED', 'This room already has both photos.', 409);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse('BAD_REQUEST', 'Expected multipart form data with a photo.', 400);
  }

  let photo;
  try {
    photo = await extractValidatedPhoto(formData);
  } catch (err) {
    return errorResponse('INVALID_PHOTO', err instanceof Error ? err.message : 'Invalid photo upload.', 400);
  }

  const key = roomPhotoKey(auth.row.room_id, 'partner');
  const completedAt = Date.now();
  try {
    const claimed = await env.DB.prepare(
      `UPDATE rooms SET status = 'partner_uploading'
       WHERE room_id = ? AND status = 'partner_joined'
         AND join_status = 'approved' AND partner_session_hash = ? AND expires_at > ?`,
    )
      .bind(auth.row.room_id, auth.sessionHash, completedAt)
      .run();
    if (!claimed.meta.changes || claimed.meta.changes < 1) {
      return errorResponse('ALREADY_COMPLETED', 'This room already has both photos.', 409);
    }

    await env.PHOTOS_BUCKET.put(key, photo.bytes, {
      httpMetadata: { contentType: photo.mime },
    });
    const update = await env.DB.prepare(
      `UPDATE rooms
       SET status = 'completed', partner_completed_at = ?
       WHERE room_id = ? AND status = 'partner_uploading'
         AND join_status = 'approved' AND partner_session_hash = ? AND expires_at > ?`,
    )
      .bind(completedAt, auth.row.room_id, auth.sessionHash, completedAt)
      .run();
    if (!update.meta.changes || update.meta.changes < 1) {
      await env.PHOTOS_BUCKET.delete(key);
      return errorResponse('ALREADY_COMPLETED', 'This room is no longer available for a photo.', 409);
    }
  } catch {
    await env.PHOTOS_BUCKET.delete(key).catch(() => undefined);
    await env.DB.prepare(
      `UPDATE rooms SET status = 'partner_joined'
       WHERE room_id = ? AND status = 'partner_uploading' AND partner_session_hash = ?`,
    )
      .bind(auth.row.room_id, auth.sessionHash)
      .run()
      .catch(() => undefined);
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not save your photo. It remains on this device; please try again.', 503);
  }

  const updatedRow: RoomRow = {
    ...auth.row,
    status: 'completed',
    partner_completed_at: completedAt,
  };
  return jsonResponse({ room: toRoomDTO(updatedRow, 'partner') });
};
