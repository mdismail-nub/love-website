import type { Env } from '../../../lib/types';
import { errorResponse, jsonResponse } from '../../../lib/security';
import { authenticateRoomMember, getCsrfCookie, toRoomDTO } from '../../../lib/roomSecurity';

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;

  if (auth.role === 'pending' && auth.row.join_status !== 'pending') {
    return errorResponse('FORBIDDEN', 'This join request is no longer active.', 403);
  }
  return jsonResponse({
    room: toRoomDTO(auth.row, auth.role),
    csrfToken: getCsrfCookie(request, auth.row.room_id),
  });
};
