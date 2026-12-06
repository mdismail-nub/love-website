import type { Env } from './types';
import { DEFAULT_TTL_DAYS, errorResponse, isValidTokenFormat, parseTtlMs } from './security';

export const ROOM_CODE_TTL_MS = 10 * 60 * 1000;
export const ROOM_PHOTO_INDEX = 0;
const ROOM_ID_REGEX = /^[A-Za-z0-9_-]{24,64}$/;

export const ALLOWED_FRAME_IDS = new Set([
  'torn-paper',
  'classic-instant',
  'vintage-film',
  'scrapbook',
  'clean-modern',
  'double-grid',
  'cinema-letterbox',
  'notebook-grid',
  'postage-stamp',
  'duo-archive',
]);

export interface RoomRow {
  room_id: string;
  owner_key_hash: string | null;
  partner_key_hash: string | null;
  invite_token_hash: string | null;
  status: 'waiting_for_partner' | 'partner_joined' | 'partner_uploading' | 'completed' | 'closed';
  frame_id: string;
  cues_json: string;
  bpm: number;
  song_type: 'builtin' | 'custom';
  song_name: string | null;
  song_mime: string | null;
  song_duration_sec: number | null;
  song_start_sec: number;
  owner_completed_at: number | null;
  partner_joined_at: number | null;
  partner_completed_at: number | null;
  revoked_at: number | null;
  closed_at: number | null;
  created_at: number;
  expires_at: number;
  code_hash: string | null;
  code_expires_at: number | null;
  owner_session_hash: string | null;
  pending_session_hash: string | null;
  partner_session_hash: string | null;
  join_status: 'none' | 'pending' | 'approved' | 'rejected';
}

export async function sha256Hex(value: string): Promise<string> {
  return digestHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

function digestHex(digest: ArrayBuffer): string {
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function secretBytes(env: Env): Uint8Array | null {
  const secret = env.ROOM_CODE_SECRET;
  return secret && new TextEncoder().encode(secret).length >= 32
    ? new TextEncoder().encode(secret)
    : null;
}

export async function keyedHash(env: Env, value: string): Promise<string | null> {
  const secret = secretBytes(env);
  if (!secret) return null;
  const key = await crypto.subtle.importKey(
    'raw',
    secret,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return digestHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
}

export function generateRoomCode(): string {
  const range = 0x100000000;
  const limit = Math.floor(range / 1_000_000) * 1_000_000;
  const value = new Uint32Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return String(value[0] % 1_000_000).padStart(6, '0');
}

export function isValidRoomId(value: string | undefined): value is string {
  return typeof value === 'string' && ROOM_ID_REGEX.test(value);
}

export function roomPhotoKey(roomId: string, side: 'owner' | 'partner', index = 0): string {
  return `rooms/${roomId}/${side}/${index}`;
}

export function roomAudioKey(roomId: string): string {
  return `rooms/${roomId}/audio`;
}

export async function purgeRoomAssets(env: Env, roomId: string): Promise<void> {
  const keys = [roomAudioKey(roomId)];
  for (let index = 0; index < 4; index++) {
    keys.push(roomPhotoKey(roomId, 'owner', index), roomPhotoKey(roomId, 'partner', index));
  }
  await env.PHOTOS_BUCKET.delete(keys);
}

export function roomCookieName(roomId: string): string {
  return `oh_room_${roomId}`;
}

export function csrfCookieName(roomId: string): string {
  return `oh_csrf_${roomId}`;
}

function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie') || '';
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export function getCsrfCookie(request: Request, roomId: string): string | null {
  return readCookie(request, csrfCookieName(roomId));
}

export function csrfHeadersValid(request: Request, roomId: string): boolean {
  const origin = request.headers.get('Origin');
  if (!origin || origin !== new URL(request.url).origin) return false;
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (fetchSite && fetchSite !== 'same-origin') return false;
  const cookieToken = getCsrfCookie(request, roomId);
  const headerToken = request.headers.get('X-CSRF-Token');
  return Boolean(cookieToken && headerToken && constantTimeEqual(cookieToken, headerToken));
}

export function setRoomCookies(
  response: Response,
  request: Request,
  roomId: string,
  sessionToken: string,
  csrfToken: string,
  expiresAt: number,
): Response {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  const path = `/api/rooms/${roomId}`;
  const headers = new Headers(response.headers);
  headers.append(
    'Set-Cookie',
    `${roomCookieName(roomId)}=${encodeURIComponent(sessionToken)}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`,
  );
  headers.append(
    'Set-Cookie',
    `${csrfCookieName(roomId)}=${encodeURIComponent(csrfToken)}; Path=${path}; Max-Age=${maxAge}; SameSite=Strict${secure}`,
  );
  headers.set('Referrer-Policy', 'no-referrer');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function constantTimeEqual(left: string, right: string): boolean {
  const leftBytes = new TextEncoder().encode(left);
  const rightBytes = new TextEncoder().encode(right);
  let mismatch = leftBytes.length ^ rightBytes.length;
  for (let i = 0; i < Math.max(leftBytes.length, rightBytes.length); i++) {
    mismatch |= (leftBytes[i] ?? 0) ^ (rightBytes[i] ?? 0);
  }
  return mismatch === 0;
}

export async function purgeExpiredRoom(env: Env, roomId: string): Promise<void> {
  await purgeRoomAssets(env, roomId);
  await env.DB.prepare('DELETE FROM rooms WHERE room_id = ?').bind(roomId).run();
}

export function toRoomDTO(row: RoomRow, role: 'owner' | 'partner' | 'pending') {
  if (role === 'pending') {
    return {
      roomId: row.room_id,
      role,
      status: row.status,
      joinStatus: row.join_status,
      expiresAt: row.expires_at,
    };
  }

  const ownerPhotos = [`/api/rooms/${row.room_id}/photos/owner/0`];
  const partnerPhotos = row.status === 'completed'
    ? [`/api/rooms/${row.room_id}/photos/partner/0`]
    : null;

  return {
    roomId: row.room_id,
    role,
    status: row.status,
    frameId: row.frame_id,
    ownerCompleted: Boolean(row.owner_completed_at),
    partnerJoined: Boolean(row.partner_joined_at),
    partnerCompleted: row.status === 'completed',
    joinRequested: role === 'owner' && row.join_status === 'pending',
    joinStatus: row.join_status,
    inviteRevoked: !row.code_hash || Boolean(row.revoked_at),
    codeExpiresAt: role === 'owner' ? row.code_expires_at : null,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    ownerCompletedAt: row.owner_completed_at,
    partnerJoinedAt: row.partner_joined_at,
    ownerPhotos,
    partnerPhotos,
  };
}

export type AuthRoomResult =
  | { ok: true; row: RoomRow; role: 'owner' | 'partner' | 'pending'; sessionHash: string }
  | { ok: false; response: Response };

export async function authenticateRoomMember(
  env: Env,
  roomId: string | undefined,
  request: Request,
): Promise<AuthRoomResult> {
  if (!isValidRoomId(roomId)) {
    return { ok: false, response: errorResponse('INVALID_ROOM', 'This private room is unavailable.', 404) };
  }

  const sessionToken = readCookie(request, roomCookieName(roomId));
  if (!sessionToken || !isValidTokenFormat(sessionToken)) {
    return { ok: false, response: errorResponse('UNAUTHORIZED', 'You do not have access to this private room.', 401) };
  }

  let row: RoomRow | null;
  try {
    row = await env.DB.prepare('SELECT * FROM rooms WHERE room_id = ?')
      .bind(roomId)
      .first<RoomRow>();
  } catch {
    return { ok: false, response: errorResponse('STORAGE_UNAVAILABLE', 'Room storage is temporarily unavailable.', 503) };
  }

  if (!row) {
    return { ok: false, response: errorResponse('NOT_FOUND', 'This private room is unavailable.', 404) };
  }

  if (row.status === 'closed' || row.closed_at) {
    return { ok: false, response: errorResponse('ROOM_CLOSED', 'This private room has been closed.', 410) };
  }

  if (Date.now() >= row.expires_at) {
    try {
      await purgeExpiredRoom(env, roomId);
    } catch {
      return { ok: false, response: errorResponse('STORAGE_UNAVAILABLE', 'Room storage is temporarily unavailable.', 503) };
    }
    return { ok: false, response: errorResponse('EXPIRED', 'This private room has expired and its photos are being deleted.', 410) };
  }

  if (row.join_status === 'pending' && row.code_expires_at !== null && Date.now() >= row.code_expires_at) {
    try {
      await env.DB.prepare(
        `UPDATE rooms
         SET code_hash = NULL, code_expires_at = NULL, pending_session_hash = NULL,
             join_status = 'rejected', revoked_at = ?
         WHERE room_id = ? AND join_status = 'pending' AND code_expires_at <= ?`,
      )
        .bind(Date.now(), roomId, Date.now())
        .run();
      row = {
        ...row,
        code_hash: null,
        code_expires_at: null,
        pending_session_hash: null,
        join_status: 'rejected',
        revoked_at: Date.now(),
      };
    } catch {
      return { ok: false, response: errorResponse('STORAGE_UNAVAILABLE', 'Room storage is temporarily unavailable.', 503) };
    }
  }

  const sessionHash = await sha256Hex(sessionToken);
  if (row.owner_session_hash && constantTimeEqual(sessionHash, row.owner_session_hash)) {
    return { ok: true, row, role: 'owner', sessionHash };
  }
  if (row.partner_session_hash && constantTimeEqual(sessionHash, row.partner_session_hash)) {
    return { ok: true, row, role: 'partner', sessionHash };
  }
  if (row.pending_session_hash && constantTimeEqual(sessionHash, row.pending_session_hash)) {
    return { ok: true, row, role: 'pending', sessionHash };
  }

  return { ok: false, response: errorResponse('FORBIDDEN', 'You do not have permission to access this private room.', 403) };
}

export function roomTtlMs(env: Env): number {
  return parseTtlMs(env.SESSION_TTL_DAYS || String(DEFAULT_TTL_DAYS));
}
