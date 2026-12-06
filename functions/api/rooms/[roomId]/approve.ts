import type { Env } from '../../../lib/types';
import { errorResponse, jsonResponse } from '../../../lib/security';
import { authenticateRoomMember, csrfHeadersValid, toRoomDTO, type RoomRow } from '../../../lib/roomSecurity';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;
  if (auth.role !== 'owner') {
    return errorResponse('FORBIDDEN', 'Only the room creator can approve a join request.', 403);
  }
  if (!csrfHeadersValid(request, auth.row.room_id)) {
    return errorResponse('CSRF_INVALID', 'Refresh the room before trying again.', 403);
  }
  if (auth.row.join_status !== 'pending' || !auth.row.pending_session_hash) {
    return errorResponse('NO_JOIN_REQUEST', 'There is no pending partner request to approve.', 409);
  }

  const now = Date.now();
  try {
    const result = await env.DB.prepare(
      `UPDATE rooms
       SET partner_session_hash = pending_session_hash,
           pending_session_hash = NULL,
           join_status = 'approved',
           code_hash = NULL,
           code_expires_at = NULL,
           partner_joined_at = ?,
           status = 'partner_joined'
       WHERE room_id = ? AND join_status = 'pending'
         AND pending_session_hash IS NOT NULL AND code_expires_at > ?
         AND expires_at > ? AND closed_at IS NULL`,
    )
      .bind(now, auth.row.room_id, now, now)
      .run();
    if (!result.meta.changes || result.meta.changes < 1) {
      return errorResponse('NO_JOIN_REQUEST', 'The join request is no longer available.', 409);
    }
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not approve the request right now.', 503);
  }

  const updatedRow: RoomRow = {
    ...auth.row,
    partner_session_hash: auth.row.pending_session_hash,
    pending_session_hash: null,
    join_status: 'approved',
    code_hash: null,
    code_expires_at: null,
    partner_joined_at: now,
    status: 'partner_joined',
  };
  return jsonResponse({ room: toRoomDTO(updatedRow, 'owner') });
};
