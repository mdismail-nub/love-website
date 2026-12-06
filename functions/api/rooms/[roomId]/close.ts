import type { Env } from '../../../lib/types';
import { errorResponse, jsonResponse } from '../../../lib/security';
import { authenticateRoomMember, csrfHeadersValid, purgeRoomAssets, roomCookieName, csrfCookieName } from '../../../lib/roomSecurity';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;

  if (auth.role !== 'owner') {
    return errorResponse('FORBIDDEN', 'Only the room owner can close this room.', 403);
  }
  if (!csrfHeadersValid(request, auth.row.room_id)) {
    return errorResponse('CSRF_INVALID', 'Refresh the room before trying again.', 403);
  }

  const now = Date.now();

  try {
    await purgeRoomAssets(env, auth.row.room_id);
    await env.DB.prepare(
      `UPDATE rooms
       SET status = 'closed', closed_at = ?, invite_token_hash = NULL,
           code_hash = NULL, code_expires_at = NULL, pending_session_hash = NULL
       WHERE room_id = ?`,
    )
      .bind(now, auth.row.room_id)
      .run();
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not close the room right now.', 503);
  }

  const response = jsonResponse({ ok: true });
  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', `${roomCookieName(auth.row.room_id)}=; Path=/api/rooms/${auth.row.room_id}; Max-Age=0; HttpOnly; SameSite=Strict`);
  headers.append('Set-Cookie', `${csrfCookieName(auth.row.room_id)}=; Path=/api/rooms/${auth.row.room_id}; Max-Age=0; SameSite=Strict`);
  return new Response(response.body, { status: response.status, headers });
};
