import type { Env } from '../../lib/types';
import {
  errorResponse,
  extractValidatedPhoto,
  generateShareToken,
  isSameOriginRequest,
  jsonResponse,
} from '../../lib/security';
import {
  ALLOWED_FRAME_IDS,
  ROOM_CODE_TTL_MS,
  generateRoomCode,
  keyedHash,
  roomPhotoKey,
  roomTtlMs,
  setRoomCookies,
  sha256Hex,
  toRoomDTO,
  type RoomRow,
} from '../../lib/roomSecurity';

const EMPTY_CUES = '[]';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!isSameOriginRequest(request)) {
    return errorResponse('ORIGIN_INVALID', 'Room creation must come from this website.', 403);
  }
  if (!env.ROOM_CODE_SECRET || new TextEncoder().encode(env.ROOM_CODE_SECRET).length < 32) {
    return errorResponse(
      'SECURITY_NOT_CONFIGURED',
      'Private room codes are not configured. Set ROOM_CODE_SECRET to a random secret of at least 32 characters.',
      503,
    );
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

  const rawFrameId = formData.get('frameId');
  const frameId = typeof rawFrameId === 'string' && ALLOWED_FRAME_IDS.has(rawFrameId)
    ? rawFrameId
    : 'torn-paper';

  const roomId = generateShareToken();
  const sessionToken = generateShareToken();
  const csrfToken = generateShareToken();
  const [ownerSessionHash] = await Promise.all([sha256Hex(sessionToken)]);
  const now = Date.now();
  const expiresAt = now + roomTtlMs(env);
  const codeExpiresAt = Math.min(expiresAt, now + ROOM_CODE_TTL_MS);
  const ownerPhotoObjectKey = roomPhotoKey(roomId, 'owner');

  try {
    await env.PHOTOS_BUCKET.put(ownerPhotoObjectKey, photo.bytes, {
      httpMetadata: { contentType: photo.mime },
    });
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not save your photo. Please try again.', 503);
  }

  let code: string | null = null;
  let codeHash: string | null = null;
  let inserted = false;
  for (let attempt = 0; attempt < 8 && !inserted; attempt++) {
    const candidate = generateRoomCode();
    const candidateHash = await keyedHash(env, `room-code:${candidate}`);
    if (!candidateHash) break;
    try {
      const existing = await env.DB.prepare('SELECT 1 FROM rooms WHERE code_hash = ?')
        .bind(candidateHash)
        .first();
      if (existing) continue;

      await env.DB.prepare(
        `INSERT INTO rooms (
          room_id, owner_key_hash, partner_key_hash, invite_token_hash,
          status, frame_id, cues_json, bpm, song_type, song_name, song_mime,
          song_duration_sec, song_start_sec, owner_completed_at,
          partner_joined_at, partner_completed_at, revoked_at, closed_at,
          created_at, expires_at, code_hash, code_expires_at,
          owner_session_hash, pending_session_hash, partner_session_hash, join_status
        ) VALUES (?, '', NULL, NULL, 'waiting_for_partner', ?, ?, 96, 'builtin',
          'other half beat (96 BPM)', NULL, NULL, 0, ?, NULL, NULL, NULL, NULL,
          ?, ?, ?, ?, ?, NULL, NULL, 'none')`,
      )
        .bind(
          roomId,
          frameId,
          EMPTY_CUES,
          now,
          now,
          expiresAt,
          candidateHash,
          codeExpiresAt,
          ownerSessionHash,
        )
        .run();
      code = candidate;
      codeHash = candidateHash;
      inserted = true;
    } catch {
      break;
    }
  }

  if (!inserted || !code || !codeHash) {
    await env.PHOTOS_BUCKET.delete(ownerPhotoObjectKey).catch(() => undefined);
    return errorResponse('STORAGE_UNAVAILABLE', 'Could not create your private room. Please try again.', 503);
  }

  const row: RoomRow = {
    room_id: roomId,
    owner_key_hash: '',
    partner_key_hash: null,
    invite_token_hash: null,
    status: 'waiting_for_partner',
    frame_id: frameId,
    cues_json: EMPTY_CUES,
    bpm: 96,
    song_type: 'builtin',
    song_name: 'other half beat (96 BPM)',
    song_mime: null,
    song_duration_sec: null,
    song_start_sec: 0,
    owner_completed_at: now,
    partner_joined_at: null,
    partner_completed_at: null,
    revoked_at: null,
    closed_at: null,
    created_at: now,
    expires_at: expiresAt,
    code_hash: codeHash,
    code_expires_at: codeExpiresAt,
    owner_session_hash: ownerSessionHash,
    pending_session_hash: null,
    partner_session_hash: null,
    join_status: 'none',
  };

  const response = jsonResponse(
    {
      room: toRoomDTO(row, 'owner'),
      joinCode: code,
      csrfToken,
      codeExpiresAt,
    },
    201,
  );
  return setRoomCookies(response, request, roomId, sessionToken, csrfToken, expiresAt);
};
