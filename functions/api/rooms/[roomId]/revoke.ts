import type { Env } from '../../../lib/types';
import { errorResponse, jsonResponse } from '../../../lib/security';
import { authenticateRoomMember, csrfHeadersValid, toRoomDTO } from '../../../lib/roomSecurity';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;

  if (auth.role !== 'owner') {
    return errorResponse('FORBIDDEN', 'Only the room creator can revoke the join code.', 403);
  }
  if (!csrfHeadersValid(request, auth.row.room_id)) {
    return errorResponse('CSRF_INVALID', 'Refresh the room before trying again.', 403);
  }

  const now = Date.now();
  try {
    await env.DB.prepare(
      `UPDATE rooms
       SET invite_token_hash = NULL, code_hash = NULL, code_expires_at = NULL,
           pending_session_hash = NULL, join_status = CASE WHEN join_status = 'pending' THEN 'rejected' ELSE join_status END,
           revoked_at = ?
       WHERE room_id = ?`,
    )
      .bind(now, auth.row.room_id)
      .run();
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not revoke the invite right now.', 503);
  }

  return jsonResponse({
    room: toRoomDTO({
      ...auth.row,
      invite_token_hash: null,
      code_hash: null,
      code_expires_at: null,
      pending_session_hash: null,
      join_status: auth.row.join_status === 'pending' ? 'rejected' : auth.row.join_status,
      revoked_at: now,
    }, 'owner'),
  });
};
