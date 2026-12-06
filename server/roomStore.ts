import crypto from 'node:crypto';

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const DEFAULT_TTL_DAYS = 7;
export const ROOM_CODE_TTL_MS = 10 * 60 * 1000;

const TOKEN_REGEX = /^[A-Za-z0-9_-]{24,64}$/;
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
  status: 'waiting_for_partner' | 'partner_joined' | 'partner_uploading' | 'completed' | 'closed';
  frame_id: string;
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

export interface StoredPhoto {
  bytes: Uint8Array;
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
}

interface JoinAttemptRecord {
  failures: number;
  blocked_until: number;
  updated_at: number;
}

const configuredSecret = process.env.ROOM_CODE_SECRET;
const ROOM_SECRET =
  configuredSecret && Buffer.byteLength(configuredSecret, 'utf8') >= 32
    ? configuredSecret
    : (() => {
        const generated = crypto.randomBytes(32).toString('base64url');
        console.warn('[other-half] ROOM_CODE_SECRET not configured — using ephemeral secret for this session.');
        return generated;
      })();

export const roomsStore = new Map<string, RoomRow>();
export const codeHashIndex = new Map<string, string>();
export const joinAttemptsStore = new Map<string, JoinAttemptRecord>();
export const photosStore = new Map<string, StoredPhoto>();

export function generateShareToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function isValidTokenFormat(token: string | undefined): token is string {
  return typeof token === 'string' && TOKEN_REGEX.test(token);
}

export function isValidRoomId(value: string | undefined): value is string {
  return typeof value === 'string' && ROOM_ID_REGEX.test(value);
}

export function parseTtlMs(ttlDaysRaw?: string): number {
  const parsed = Number(ttlDaysRaw);
  const days = Number.isFinite(parsed) && parsed > 0 && parsed <= 90 ? parsed : DEFAULT_TTL_DAYS;
  return Math.floor(days * 24 * 60 * 60 * 1000);
}

export function roomTtlMs(): number {
  return parseTtlMs(process.env.SESSION_TTL_DAYS || String(DEFAULT_TTL_DAYS));
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function keyedHash(value: string): string {
  return crypto.createHmac('sha256', Buffer.from(ROOM_SECRET, 'utf8')).update(value, 'utf8').digest('hex');
}

export function generateRoomCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function roomPhotoKey(roomId: string, side: 'owner' | 'partner', index = 0): string {
  return `rooms/${roomId}/${side}/${index}`;
}

export function purgeRoomAssets(roomId: string): void {
  photosStore.delete(`rooms/${roomId}/audio`);
  for (let index = 0; index < 4; index++) {
    photosStore.delete(roomPhotoKey(roomId, 'owner', index));
    photosStore.delete(roomPhotoKey(roomId, 'partner', index));
  }
}

export function purgeExpiredRoom(roomId: string): void {
  const existing = roomsStore.get(roomId);
  if (existing?.code_hash) {
    codeHashIndex.delete(existing.code_hash);
  }
  purgeRoomAssets(roomId);
  roomsStore.delete(roomId);
}

export function clearRoomCode(row: RoomRow): void {
  if (row.code_hash) {
    codeHashIndex.delete(row.code_hash);
  }
  row.code_hash = null;
  row.code_expires_at = null;
}

export function detectImageMime(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length < 12) return null;

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export async function extractValidatedPhoto(formData: FormData, field = 'photo'): Promise<StoredPhoto> {
  const entry = formData.get(field);
  if (!(entry instanceof File)) {
    throw new Error('Choose a photo to continue.');
  }
  if (entry.size === 0 || entry.size > MAX_PHOTO_BYTES) {
    throw new Error(`Photo must be between 1 byte and ${Math.round(MAX_PHOTO_BYTES / (1024 * 1024))} MB.`);
  }
  const bytes = new Uint8Array(await entry.arrayBuffer());
  const mime = detectImageMime(bytes);
  if (!mime) {
    throw new Error('Photo must be a valid JPEG, PNG, or WebP image.');
  }
  return { bytes, mime };
}

export function constantTimeEqual(left: string, right: string): boolean {
  const leftBuf = Buffer.from(left, 'utf8');
  const rightBuf = Buffer.from(right, 'utf8');
  const maxLen = Math.max(leftBuf.length, rightBuf.length);
  let mismatch = leftBuf.length ^ rightBuf.length;
  for (let i = 0; i < maxLen; i++) {
    mismatch |= (leftBuf[i] ?? 0) ^ (rightBuf[i] ?? 0);
  }
  return mismatch === 0;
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
  const partnerPhotos = row.status === 'completed' ? [`/api/rooms/${row.room_id}/photos/partner/0`] : null;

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

export function isRateLimited(scopeHashes: string[], now: number): boolean {
  return scopeHashes.some((scopeHash) => {
    const record = joinAttemptsStore.get(scopeHash);
    return Boolean(record && record.blocked_until > now);
  });
}

export function recordJoinFailure(scopeHashes: string[], now: number): void {
  for (const scopeHash of scopeHashes) {
    const existing = joinAttemptsStore.get(scopeHash);
    if (!existing) {
      joinAttemptsStore.set(scopeHash, {
        failures: 1,
        blocked_until: now + 1000,
        updated_at: now,
      });
    } else {
      const shift = Math.min(existing.failures, 6);
      const backoff = Math.min(60000, 1000 * (1 << shift));
      existing.failures = Math.min(existing.failures + 1, 16);
      existing.blocked_until = now + backoff;
      existing.updated_at = now;
    }
  }
}

export function clearJoinFailures(scopeHashes: string[]): void {
  for (const scopeHash of scopeHashes) {
    joinAttemptsStore.delete(scopeHash);
  }
}

export function cleanupExpiredRooms(): void {
  const now = Date.now();
  for (const [roomId, row] of roomsStore.entries()) {
    if (now >= row.expires_at || row.status === 'closed') {
      purgeExpiredRoom(roomId);
      continue;
    }
    if (
      row.code_expires_at !== null &&
      now >= row.code_expires_at &&
      row.status !== 'completed'
    ) {
      clearRoomCode(row);
      row.pending_session_hash = null;
      if (row.join_status === 'pending') {
        row.join_status = 'rejected';
        row.revoked_at = now;
      }
    }
  }
  const cutoff = now - 24 * 60 * 60 * 1000;
  for (const [scopeHash, record] of joinAttemptsStore.entries()) {
    if (record.updated_at < cutoff) {
      joinAttemptsStore.delete(scopeHash);
    }
  }
}
