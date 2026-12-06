import type { Env } from '../../lib/types';
import { errorResponse, generateShareToken, isSameOriginRequest, jsonResponse } from '../../lib/security';
import {
  keyedHash,
  purgeExpiredRoom,
  setRoomCookies,
  sha256Hex,
  type RoomRow,
} from '../../lib/roomSecurity';

const GENERIC_CODE_ERROR =
  'We could not start a request. Check the code or ask the room creator if it is still available.';

async function isRateLimited(env: Env, scopeHashes: string[], now: number): Promise<boolean> {
  const rows = await Promise.all(
    scopeHashes.map((scopeHash) =>
      env.DB.prepare('SELECT blocked_until FROM room_join_attempts WHERE scope_hash = ?')
        .bind(scopeHash)
        .first<{ blocked_until: number }>(),
    ),
  );
  return rows.some((row) => row && row.blocked_until > now);
}

async function recordFailure(env: Env, scopeHashes: string[], now: number): Promise<void> {
  await env.DB.batch(
    scopeHashes.map((scopeHash) =>
      env.DB.prepare(
        `INSERT INTO room_join_attempts (scope_hash, failures, blocked_until, updated_at)
         VALUES (?, 1, ? + 1000, ?)
         ON CONFLICT(scope_hash) DO UPDATE SET
           failures = MIN(room_join_attempts.failures + 1, 16),
           blocked_until = excluded.updated_at +
             MIN(60000, 1000 * (1 << MIN(room_join_attempts.failures, 6))),
           updated_at = excluded.updated_at`,
      ).bind(scopeHash, now, now),
    ),
  );
}

async function clearFailures(env: Env, scopeHashes: string[]): Promise<void> {
  await env.DB.batch(
    scopeHashes.map((scopeHash) =>
      env.DB.prepare('DELETE FROM room_join_attempts WHERE scope_hash = ?').bind(scopeHash),
    ),
  );
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!isSameOriginRequest(request)) {
    return errorResponse('ORIGIN_INVALID', 'Join requests must come from this website.', 403);
  }
  if (!env.ROOM_CODE_SECRET || new TextEncoder().encode(env.ROOM_CODE_SECRET).length < 32) {
    return errorResponse('SECURITY_NOT_CONFIGURED', 'Private room codes are unavailable right now.', 503);
  }

  let body: { code?: unknown };
  try {
    body = (await request.json()) as { code?: unknown };
  } catch {
    body = {};
  }

  const code = typeof body.code === 'string' && /^\d{6}$/.test(body.code) ? body.code : 'invalid';
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Real-IP') || 'unknown';
  const [ipScope, codeHash, ipCodeScope] = await Promise.all([
    keyedHash(env, `rate:ip:${ip}`),
    keyedHash(env, `room-code:${code}`),
    keyedHash(env, `rate:ip-code:${ip}:${code}`),
  ]);
  if (!ipScope || !codeHash || !ipCodeScope) {
    return errorResponse('SECURITY_NOT_CONFIGURED', 'Private room codes are unavailable right now.', 503);
  }
  const scopes = [ipScope, ipCodeScope];
  const now = Date.now();

  try {
    if (await isRateLimited(env, scopes, now)) {
      return errorResponse('JOIN_REQUEST_UNAVAILABLE', GENERIC_CODE_ERROR, 404);
    }
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not start a join request right now.', 503);
  }

  let row: RoomRow | null;
  try {
    row = await env.DB.prepare('SELECT * FROM rooms WHERE code_hash = ?')
      .bind(codeHash)
      .first<RoomRow>();
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not start a join request right now.', 503);
  }

  if (
    !row ||
    !row.owner_session_hash ||
    !row.code_expires_at ||
    now >= row.code_expires_at ||
    now >= row.expires_at ||
    row.status !== 'waiting_for_partner' ||
    row.join_status !== 'none' ||
    row.pending_session_hash !== null ||
    row.partner_session_hash !== null ||
    row.closed_at !== null
  ) {
    try {
      await recordFailure(env, scopes, now);
      if (row && row.code_expires_at && now >= row.code_expires_at && row.status !== 'completed') {
        await env.DB.prepare(
          `UPDATE rooms
           SET code_hash = NULL, code_expires_at = NULL,
               pending_session_hash = NULL,
               join_status = CASE WHEN join_status = 'pending' THEN 'rejected' ELSE join_status END
           WHERE room_id = ? AND code_expires_at <= ?`,
        )
          .bind(row.room_id, now)
          .run();
      }
      if (row && now >= row.expires_at) await purgeExpiredRoom(env, row.room_id);
    } catch {
      return errorResponse('STORAGE_UNAVAILABLE', 'Could not start a join request right now.', 503);
    }
    return errorResponse('JOIN_REQUEST_UNAVAILABLE', GENERIC_CODE_ERROR, 404);
  }

  const pendingToken = generateShareToken();
  const csrfToken = generateShareToken();
  const pendingSessionHash = await sha256Hex(pendingToken);

  try {
    const result = await env.DB.prepare(
      `UPDATE rooms
       SET pending_session_hash = ?, join_status = 'pending'
       WHERE room_id = ? AND code_hash = ? AND join_status = 'none'
         AND pending_session_hash IS NULL AND partner_session_hash IS NULL
         AND code_expires_at > ? AND expires_at > ? AND closed_at IS NULL`,
    )
      .bind(pendingSessionHash, row.room_id, codeHash, now, now)
      .run();

    if (!result.meta.changes || result.meta.changes < 1) {
      await recordFailure(env, scopes, now);
      return errorResponse('JOIN_REQUEST_UNAVAILABLE', GENERIC_CODE_ERROR, 404);
    }
    await clearFailures(env, scopes);
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not start a join request right now.', 503);
  }

  const response = jsonResponse({
    roomId: row.room_id,
    status: 'pending',
    message: 'Your request was sent. The room creator must approve it before you can see or add photos.',
    csrfToken,
  });
  return setRoomCookies(response, request, row.room_id, pendingToken, csrfToken, row.expires_at);
};
