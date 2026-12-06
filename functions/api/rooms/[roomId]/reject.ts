import type { Env } from '../../../lib/types';
import { errorResponse, jsonResponse } from '../../../lib/security';
import { authenticateRoomMember, csrfHeadersValid, toRoomDTO, type RoomRow } from '../../../lib/roomSecurity';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;
  if (auth.role !== 'owner') {
    return errorResponse('FORBIDDEN', 'Only the room creator can decline a join request.', 403);
  }
  if (!csrfHeadersValid(request, auth.row.room_id)) {
    return errorResponse('CSRF_INVALID', 'Refresh the room before trying again.', 403);
  }
  if (auth.row.join_status !== 'pending') {
    return errorResponse('NO_JOIN_REQUEST', 'There is no pending partner request to decline.', 409);
  }

  const now = Date.now();
  try {
    await env.DB.prepare(
      `UPDATE rooms
       SET pending_session_hash = NULL, code_hash = NULL, code_expires_at = NULL,
           join_status = 'rejected', revoked_at = ?
       WHERE room_id = ? AND join_status = 'pending'`,
    )
      .bind(now, auth.row.room_id)
      .run();
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not decline the request right now.', 503);
  }

  const updatedRow: RoomRow = {
    ...auth.row,
    pending_session_hash: null,
    code_hash: null,
    code_expires_at: null,
    join_status: 'rejected',
    revoked_at: now,
  };
  return jsonResponse({ room: toRoomDTO(updatedRow, 'owner') });
};
