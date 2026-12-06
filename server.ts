import fs from 'node:fs';
import path from 'node:path';
import express, { type Request as ExpressRequest, type Response as ExpressResponse } from 'express';
import {
  ALLOWED_FRAME_IDS,
  MAX_ACTIVE_ROOMS,
  ROOM_CODE_TTL_MS,
  allocateUniqueRoomCode,
  cleanupExpiredRooms,
  clearJoinFailures,
  clearRoomCode,
  codeHashIndex,
  constantTimeEqual,
  extractValidatedPhoto,
  generateShareToken,
  generateUniqueRoomId,
  isCreateRateLimited,
  isRateLimited,
  isValidRoomId,
  isValidTokenFormat,
  keyedHash,
  photosStore,
  purgeExpiredRoom,
  purgeRoomAssets,
  recordJoinFailure,
  roomPhotoKey,
  roomTtlMs,
  roomsStore,
  sanitizeFrameTextMap,
  sha256Hex,
  toRoomDTO,
  type RoomRow,
} from './server/roomStore.ts';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const GENERIC_CODE_ERROR =
  'We could not start a request. Check the code or ask the room creator if it is still available.';

function roomCookieName(roomId: string): string {
  return `oh_room_${roomId}`;
}

function csrfCookieName(roomId: string): string {
  return `oh_csrf_${roomId}`;
}

function requestProtocol(req: ExpressRequest): string {
  const forwarded = req.get('x-forwarded-proto');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.protocol || 'http';
}

function requestHost(req: ExpressRequest): string {
  const forwarded = req.get('x-forwarded-host');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.get('host') || `127.0.0.1:${PORT}`;
}

function requestOrigin(req: ExpressRequest): string {
  return `${requestProtocol(req)}://${requestHost(req)}`;
}

function clientIpIdentifier(req: ExpressRequest): string {
  const rawIp = req.ip || req.socket?.remoteAddress || 'unknown';
  const isLoopback = rawIp === '127.0.0.1' || rawIp === '::1' || rawIp === '::ffff:127.0.0.1';
  if (isLoopback) {
    const testHeader = req.get('cf-connecting-ip');
    if (testHeader && testHeader.length <= 64) {
      return testHeader;
    }
  }
  return rawIp;
}

function readCookie(req: ExpressRequest, name: string): string | null {
  const cookieHeader = req.get('cookie') || '';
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

function isSameOriginRequest(req: ExpressRequest): boolean {
  const origin = req.get('origin');
  if (!origin || origin !== requestOrigin(req)) return false;
  const fetchSite = req.get('sec-fetch-site');
  return !fetchSite || fetchSite === 'same-origin';
}

function csrfHeadersValid(req: ExpressRequest, roomId: string): boolean {
  if (!isSameOriginRequest(req)) return false;
  const cookieToken = readCookie(req, csrfCookieName(roomId));
  const headerToken = req.get('x-csrf-token');
  return Boolean(cookieToken && headerToken && constantTimeEqual(cookieToken, headerToken));
}

function setSecurityHeaders(res: ExpressResponse): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function sendJson(res: ExpressResponse, data: unknown, status = 200): void {
  setSecurityHeaders(res);
  res.status(status).json(data);
}

function sendError(res: ExpressResponse, code: string, message: string, status: number): void {
  sendJson(res, { error: { code, message } }, status);
}

function setRoomCookies(
  req: ExpressRequest,
  res: ExpressResponse,
  roomId: string,
  sessionToken: string,
  csrfToken: string,
  expiresAt: number,
): void {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  const isHttps = requestProtocol(req) === 'https';
  const sameSiteAndSecure = isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Strict';
  const cookiePath = `/api/rooms/${roomId}`;

  res.append(
    'Set-Cookie',
    `${roomCookieName(roomId)}=${encodeURIComponent(sessionToken)}; Path=${cookiePath}; Max-Age=${maxAge}; HttpOnly; ${sameSiteAndSecure}`,
  );
  res.append(
    'Set-Cookie',
    `${csrfCookieName(roomId)}=${encodeURIComponent(csrfToken)}; Path=${cookiePath}; Max-Age=${maxAge}; ${sameSiteAndSecure}`,
  );
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function clearRoomCookies(req: ExpressRequest, res: ExpressResponse, roomId: string): void {
  const isHttps = requestProtocol(req) === 'https';
  const sameSiteAndSecure = isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Strict';
  const cookiePath = `/api/rooms/${roomId}`;

  res.append(
    'Set-Cookie',
    `${roomCookieName(roomId)}=; Path=${cookiePath}; Max-Age=0; HttpOnly; ${sameSiteAndSecure}`,
  );
  res.append(
    'Set-Cookie',
    `${csrfCookieName(roomId)}=; Path=${cookiePath}; Max-Age=0; ${sameSiteAndSecure}`,
  );
}

function paramString(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

type AuthResult =
  | { ok: true; row: RoomRow; role: 'owner' | 'partner' | 'pending'; sessionHash: string }
  | { ok: false };

function authenticateRoomMember(req: ExpressRequest, res: ExpressResponse, roomId: string | undefined): AuthResult {
  if (!isValidRoomId(roomId)) {
    sendError(res, 'INVALID_ROOM', 'This private room is unavailable.', 404);
    return { ok: false };
  }

  const sessionToken = readCookie(req, roomCookieName(roomId));
  if (!sessionToken || !isValidTokenFormat(sessionToken)) {
    sendError(res, 'UNAUTHORIZED', 'You do not have access to this private room.', 401);
    return { ok: false };
  }

  const row = roomsStore.get(roomId);
  if (!row) {
    sendError(res, 'NOT_FOUND', 'This private room is unavailable.', 404);
    return { ok: false };
  }

  if (row.status === 'closed' || row.closed_at) {
    sendError(res, 'ROOM_CLOSED', 'This private room has been closed.', 410);
    return { ok: false };
  }

  const now = Date.now();
  if (now >= row.expires_at) {
    purgeExpiredRoom(roomId);
    sendError(res, 'EXPIRED', 'This private room has expired and its photos are being deleted.', 410);
    return { ok: false };
  }

  if (row.join_status === 'pending' && row.code_expires_at !== null && now >= row.code_expires_at) {
    clearRoomCode(row);
    row.pending_session_hash = null;
    row.join_status = 'rejected';
    row.revoked_at = now;
  }

  const sessionHash = sha256Hex(sessionToken);
  if (row.owner_session_hash && constantTimeEqual(sessionHash, row.owner_session_hash)) {
    return { ok: true, row, role: 'owner', sessionHash };
  }
  if (row.partner_session_hash && constantTimeEqual(sessionHash, row.partner_session_hash)) {
    return { ok: true, row, role: 'partner', sessionHash };
  }
  if (row.pending_session_hash && constantTimeEqual(sessionHash, row.pending_session_hash)) {
    return { ok: true, row, role: 'pending', sessionHash };
  }

  sendError(res, 'FORBIDDEN', 'You do not have permission to access this private room.', 403);
  return { ok: false };
}

async function parseMultipart(req: ExpressRequest): Promise<FormData> {
  const contentType = req.get('content-type') || '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    throw new Error('Expected multipart form data.');
  }
  const bodyBytes = req.body instanceof Buffer ? new Uint8Array(req.body) : new Uint8Array(0);
  const webRequest = new Request(`${requestOrigin(req)}${req.originalUrl}`, {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: bodyBytes,
  });
  return webRequest.formData();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  const rawUploadParser = express.raw({ type: () => true, limit: '4mb' });
  const jsonParser = express.json({ limit: '64kb' });

  app.get('/api/health', (_req, res) => {
    sendJson(res, { ok: true });
  });

  app.post('/api/rooms', rawUploadParser, async (req, res) => {
    if (!isSameOriginRequest(req)) {
      sendError(res, 'ORIGIN_INVALID', 'Room creation must come from this website.', 403);
      return;
    }

    const now = Date.now();
    const ipScope = keyedHash(`create:ip:${clientIpIdentifier(req)}`);
    if (isCreateRateLimited(ipScope, now)) {
      sendError(res, 'STORAGE_UNAVAILABLE', 'Too many rooms created recently. Please wait a moment and try again.', 429);
      return;
    }

    if (roomsStore.size >= MAX_ACTIVE_ROOMS) {
      cleanupExpiredRooms();
      if (roomsStore.size >= MAX_ACTIVE_ROOMS) {
        sendError(res, 'STORAGE_UNAVAILABLE', 'Room capacity reached right now. Please try again shortly.', 503);
        return;
      }
    }

    let formData: FormData;
    try {
      formData = await parseMultipart(req);
    } catch {
      sendError(res, 'BAD_REQUEST', 'Expected multipart form data with a photo.', 400);
      return;
    }

    let photo;
    try {
      photo = await extractValidatedPhoto(formData);
    } catch (err) {
      sendError(res, 'INVALID_PHOTO', err instanceof Error ? err.message : 'Invalid photo upload.', 400);
      return;
    }

    const rawFrameId = formData.get('frameId');
    const frameId =
      typeof rawFrameId === 'string' && ALLOWED_FRAME_IDS.has(rawFrameId) ? rawFrameId : 'couple-love-letter';
    const frameText = sanitizeFrameTextMap(formData.get('frameText'));

    const roomId = generateUniqueRoomId();
    const sessionToken = generateShareToken();
    let csrfToken = generateShareToken();
    while (csrfToken === sessionToken) {
      csrfToken = generateShareToken();
    }
    const ownerSessionHash = sha256Hex(sessionToken);
    const expiresAt = now + roomTtlMs();
    const codeExpiresAt = Math.min(expiresAt, now + ROOM_CODE_TTL_MS);

    const allocated = allocateUniqueRoomCode(now);
    if (!allocated) {
      sendError(res, 'STORAGE_UNAVAILABLE', 'Could not create your private room. Please try again.', 503);
      return;
    }

    photosStore.set(roomPhotoKey(roomId, 'owner'), photo);
    const row: RoomRow = {
      room_id: roomId,
      status: 'waiting_for_partner',
      frame_id: frameId,
      frame_text: frameText,
      owner_completed_at: now,
      partner_joined_at: null,
      partner_completed_at: null,
      revoked_at: null,
      closed_at: null,
      created_at: now,
      expires_at: expiresAt,
      code_hash: allocated.codeHash,
      code_expires_at: codeExpiresAt,
      owner_session_hash: ownerSessionHash,
      pending_session_hash: null,
      partner_session_hash: null,
      join_status: 'none',
    };
    roomsStore.set(roomId, row);
    codeHashIndex.set(allocated.codeHash, roomId);

    setRoomCookies(req, res, roomId, sessionToken, csrfToken, expiresAt);
    sendJson(
      res,
      {
        room: toRoomDTO(row, 'owner'),
        joinCode: allocated.code,
        csrfToken,
        codeExpiresAt,
      },
      201,
    );
  });

  app.post('/api/rooms/join', jsonParser, (req, res) => {
    if (!isSameOriginRequest(req)) {
      sendError(res, 'ORIGIN_INVALID', 'Join requests must come from this website.', 403);
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as { code?: unknown };
    const code = typeof body.code === 'string' && /^\d{6}$/.test(body.code) ? body.code : 'invalid';
    const ip = clientIpIdentifier(req);
    const ipScope = keyedHash(`rate:ip:${ip}`);
    const codeHash = keyedHash(`room-code:${code}`);
    const ipCodeScope = keyedHash(`rate:ip-code:${ip}:${code}`);
    const codeScope = keyedHash(`rate:code:${code}`);
    const scopes = [ipScope, ipCodeScope, codeScope];
    const now = Date.now();

    if (isRateLimited(scopes, now)) {
      sendError(res, 'JOIN_REQUEST_UNAVAILABLE', GENERIC_CODE_ERROR, 404);
      return;
    }

    const matchedRoomId = codeHashIndex.get(codeHash);
    const row = matchedRoomId ? roomsStore.get(matchedRoomId) : undefined;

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
      recordJoinFailure(scopes, now);
      if (row && row.code_expires_at && now >= row.code_expires_at && row.status !== 'completed') {
        clearRoomCode(row);
        row.pending_session_hash = null;
        if (row.join_status === 'pending') row.join_status = 'rejected';
      }
      if (row && now >= row.expires_at) {
        purgeExpiredRoom(row.room_id);
      }
      sendError(res, 'JOIN_REQUEST_UNAVAILABLE', GENERIC_CODE_ERROR, 404);
      return;
    }

    let pendingToken = generateShareToken();
    let pendingSessionHash = sha256Hex(pendingToken);
    while (constantTimeEqual(pendingSessionHash, row.owner_session_hash)) {
      pendingToken = generateShareToken();
      pendingSessionHash = sha256Hex(pendingToken);
    }
    let csrfToken = generateShareToken();
    while (csrfToken === pendingToken) {
      csrfToken = generateShareToken();
    }

    row.pending_session_hash = pendingSessionHash;
    row.join_status = 'pending';
    clearJoinFailures(scopes);

    setRoomCookies(req, res, row.room_id, pendingToken, csrfToken, row.expires_at);
    sendJson(res, {
      roomId: row.room_id,
      status: 'pending',
      message: 'Your request was sent. The room creator must approve it before you can see or add photos.',
      csrfToken,
    });
  });

  app.get('/api/rooms/:roomId', (req, res) => {
    const roomId = paramString(req.params.roomId);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (auth.role === 'pending' && auth.row.join_status !== 'pending') {
      sendError(res, 'FORBIDDEN', 'This join request is no longer active.', 403);
      return;
    }

    sendJson(res, {
      room: toRoomDTO(auth.row, auth.role),
      csrfToken: readCookie(req, csrfCookieName(auth.row.room_id)),
    });
  });

  app.post('/api/rooms/:roomId/approve', jsonParser, (req, res) => {
    const roomId = paramString(req.params.roomId);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (auth.role !== 'owner') {
      sendError(res, 'FORBIDDEN', 'Only the room creator can approve a join request.', 403);
      return;
    }
    if (!csrfHeadersValid(req, auth.row.room_id)) {
      sendError(res, 'CSRF_INVALID', 'Refresh the room before trying again.', 403);
      return;
    }
    const now = Date.now();
    if (
      auth.row.join_status !== 'pending' ||
      !auth.row.pending_session_hash ||
      !auth.row.code_expires_at ||
      now >= auth.row.code_expires_at
    ) {
      sendError(res, 'NO_JOIN_REQUEST', 'There is no pending partner request to approve.', 409);
      return;
    }

    auth.row.partner_session_hash = auth.row.pending_session_hash;
    auth.row.pending_session_hash = null;
    auth.row.join_status = 'approved';
    clearRoomCode(auth.row);
    auth.row.partner_joined_at = now;
    auth.row.status = 'partner_joined';

    sendJson(res, { room: toRoomDTO(auth.row, 'owner') });
  });

  app.post('/api/rooms/:roomId/reject', jsonParser, (req, res) => {
    const roomId = paramString(req.params.roomId);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (auth.role !== 'owner') {
      sendError(res, 'FORBIDDEN', 'Only the room creator can decline a join request.', 403);
      return;
    }
    if (!csrfHeadersValid(req, auth.row.room_id)) {
      sendError(res, 'CSRF_INVALID', 'Refresh the room before trying again.', 403);
      return;
    }
    if (auth.row.join_status !== 'pending') {
      sendError(res, 'NO_JOIN_REQUEST', 'There is no pending partner request to decline.', 409);
      return;
    }

    const now = Date.now();
    auth.row.pending_session_hash = null;
    clearRoomCode(auth.row);
    auth.row.join_status = 'rejected';
    auth.row.revoked_at = now;

    sendJson(res, { room: toRoomDTO(auth.row, 'owner') });
  });

  app.post('/api/rooms/:roomId/revoke', jsonParser, (req, res) => {
    const roomId = paramString(req.params.roomId);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (auth.role !== 'owner') {
      sendError(res, 'FORBIDDEN', 'Only the room creator can revoke the join code.', 403);
      return;
    }
    if (!csrfHeadersValid(req, auth.row.room_id)) {
      sendError(res, 'CSRF_INVALID', 'Refresh the room before trying again.', 403);
      return;
    }

    const now = Date.now();
    clearRoomCode(auth.row);
    auth.row.pending_session_hash = null;
    if (auth.row.join_status === 'pending') {
      auth.row.join_status = 'rejected';
    }
    auth.row.revoked_at = now;

    sendJson(res, { room: toRoomDTO(auth.row, 'owner') });
  });

  app.post('/api/rooms/:roomId/close', jsonParser, (req, res) => {
    const roomId = paramString(req.params.roomId);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (auth.role !== 'owner') {
      sendError(res, 'FORBIDDEN', 'Only the room owner can close this room.', 403);
      return;
    }
    if (!csrfHeadersValid(req, auth.row.room_id)) {
      sendError(res, 'CSRF_INVALID', 'Refresh the room before trying again.', 403);
      return;
    }

    purgeRoomAssets(auth.row.room_id);
    clearRoomCode(auth.row);
    auth.row.pending_session_hash = null;
    auth.row.status = 'closed';
    auth.row.closed_at = Date.now();

    clearRoomCookies(req, res, auth.row.room_id);
    sendJson(res, { ok: true });
  });

  app.post('/api/rooms/:roomId/partner-photos', rawUploadParser, async (req, res) => {
    const roomId = paramString(req.params.roomId);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (auth.role !== 'partner' || auth.row.join_status !== 'approved') {
      sendError(res, 'FORBIDDEN', 'Only an approved partner can add a photo.', 403);
      return;
    }
    if (!csrfHeadersValid(req, auth.row.room_id)) {
      sendError(res, 'CSRF_INVALID', 'Refresh the room before trying again.', 403);
      return;
    }
    if (auth.row.status !== 'partner_joined') {
      sendError(res, 'ALREADY_COMPLETED', 'This room already has both photos.', 409);
      return;
    }

    // Claim upload slot atomically before yielding to async multipart parsing
    auth.row.status = 'partner_uploading';

    let formData: FormData;
    try {
      formData = await parseMultipart(req);
    } catch {
      auth.row.status = 'partner_joined';
      sendError(res, 'BAD_REQUEST', 'Expected multipart form data with a photo.', 400);
      return;
    }

    let photo;
    try {
      photo = await extractValidatedPhoto(formData);
    } catch (err) {
      auth.row.status = 'partner_joined';
      sendError(res, 'INVALID_PHOTO', err instanceof Error ? err.message : 'Invalid photo upload.', 400);
      return;
    }

    photosStore.set(roomPhotoKey(auth.row.room_id, 'partner'), photo);
    auth.row.status = 'completed';
    auth.row.partner_completed_at = Date.now();

    sendJson(res, { room: toRoomDTO(auth.row, 'partner') });
  });

  app.get('/api/rooms/:roomId/photos/:side/:index', (req, res) => {
    const roomId = paramString(req.params.roomId);
    const side = paramString(req.params.side);
    const indexRaw = paramString(req.params.index);
    const auth = authenticateRoomMember(req, res, roomId);
    if (!auth.ok) return;

    if (side !== 'owner' && side !== 'partner') {
      sendError(res, 'INVALID_SIDE', 'Invalid photo side.', 400);
      return;
    }

    const index = Number(indexRaw);
    if (index !== 0 || !Number.isInteger(index)) {
      sendError(res, 'INVALID_INDEX', 'Invalid photo index.', 400);
      return;
    }

    if (auth.role === 'pending') {
      sendError(res, 'FORBIDDEN', 'A room creator must approve access before photos are available.', 403);
      return;
    }
    if (side === 'partner' && auth.row.status !== 'completed') {
      sendError(res, 'NOT_FOUND', 'The partner photo is not available yet.', 404);
      return;
    }

    const stored = photosStore.get(roomPhotoKey(auth.row.room_id, side));
    if (!stored) {
      sendError(res, 'NOT_FOUND', 'Photo not found.', 404);
      return;
    }

    res.setHeader('Content-Type', stored.mime);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(Buffer.from(stored.bytes));
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const cleanupTimer = setInterval(cleanupExpiredRooms, 60_000);
  cleanupTimer.unref();

  app.listen(PORT, HOST, () => {
    console.log(`lover listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
