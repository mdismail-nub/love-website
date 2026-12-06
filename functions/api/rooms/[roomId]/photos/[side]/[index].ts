import type { Env } from '../../../../../lib/types';
import { errorResponse } from '../../../../../lib/security';
import { authenticateRoomMember, roomPhotoKey } from '../../../../../lib/roomSecurity';

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const roomId = typeof params.roomId === 'string' ? params.roomId : undefined;
  const side = typeof params.side === 'string' ? params.side : undefined;
  const indexRaw = typeof params.index === 'string' ? params.index : undefined;
  const auth = await authenticateRoomMember(env, roomId, request);
  if (!auth.ok) return auth.response;

  if (side !== 'owner' && side !== 'partner') {
    return errorResponse('INVALID_SIDE', 'Invalid photo side.', 400);
  }

  const index = Number(indexRaw);
  if (index !== 0 || !Number.isInteger(index)) {
    return errorResponse('INVALID_INDEX', 'Invalid photo index.', 400);
  }

  if (auth.role === 'pending') {
    return errorResponse('FORBIDDEN', 'A room creator must approve access before photos are available.', 403);
  }
  if (side === 'partner' && auth.row.status !== 'completed') {
    return errorResponse('NOT_FOUND', 'The partner photo is not available yet.', 404);
  }

  let object;
  try {
    object = await env.PHOTOS_BUCKET.get(roomPhotoKey(auth.row.room_id, side));
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Private photo storage is temporarily unavailable.', 503);
  }
  if (!object) {
    return errorResponse('NOT_FOUND', 'Photo not found.', 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  if (!headers.get('Content-Type')) {
    headers.set('Content-Type', 'image/jpeg');
  }
  headers.set('Cache-Control', 'private, no-store');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(object.body, { status: 200, headers });
};
