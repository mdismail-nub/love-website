import assert from 'node:assert/strict';
import test from 'node:test';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8788';
const origin = new URL(baseUrl).origin;
const testClientIp = `test-${crypto.randomUUID()}`;
const png = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gJ+qQAAAABJRU5ErkJggg=='),
  (character) => character.charCodeAt(0),
);

function responseCookies(response) {
  const headers = response.headers;
  const values = typeof headers.getSetCookie === 'function'
    ? headers.getSetCookie()
    : (headers.get('set-cookie') || '').split(/,\s*(?=oh_(?:room|csrf)_)/);
  return values.map((value) => value.split(';', 1)[0]).join('; ');
}

function roomCookieName(roomId) {
  return `oh_room_${roomId}`;
}

function csrfCookieName(roomId) {
  return `oh_csrf_${roomId}`;
}

function originHeaders(extra = {}) {
  return {
    Origin: origin,
    'Sec-Fetch-Site': 'same-origin',
    'CF-Connecting-IP': testClientIp,
    ...extra,
  };
}

test('room code requests require approval and cookies protect every photo request', async (t) => {
  const photo = () => new Blob([png], { type: 'image/png' });
  const createForm = () => {
    const form = new FormData();
    form.append('photo', photo(), 'creator.png');
    form.append('frameId', 'classic-instant');
    return form;
  };

  const createdResponse = await fetch(`${baseUrl}/api/rooms`, {
    method: 'POST',
    headers: originHeaders(),
    body: createForm(),
  });
  assert.equal(createdResponse.status, 201, 'room creation should succeed (set ROOM_CODE_SECRET for local Pages)');
  const createdCookies = responseCookies(createdResponse);
  const created = await createdResponse.json();
  assert.match(created.joinCode, /^\d{6}$/);
  assert.equal(created.room.role, 'owner');
  assert.equal(created.room.ownerPhotos.length, 1);
  const roomId = created.room.roomId;
  const ownerCookie = createdCookies;
  const ownerCsrf = created.csrfToken;
  const ownerPhotoUrl = `${baseUrl}${created.room.ownerPhotos[0]}`;

  t.after(async () => {
    await fetch(`${baseUrl}/api/rooms/${roomId}/close`, {
      method: 'POST',
      headers: originHeaders({ Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf }),
      body: '{}',
    }).catch(() => undefined);
  });

  const ownerPhotoResponse = await fetch(ownerPhotoUrl, { headers: { Cookie: ownerCookie } });
  assert.equal(ownerPhotoResponse.status, 200, 'creator can read their own private photo');
  assert.match(ownerPhotoResponse.headers.get('cache-control') || '', /no-store/i);
  const anonymousPhotoResponse = await fetch(ownerPhotoUrl);
  assert.equal(anonymousPhotoResponse.status, 401, 'room identifier alone must not grant photo access');

  let invalidCode = String((Number(created.joinCode) + 1) % 1_000_000).padStart(6, '0');
  const invalidResponse = await fetch(`${baseUrl}/api/rooms/join`, {
    method: 'POST',
    headers: originHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ code: invalidCode }),
  });
  assert.equal(invalidResponse.status, 404);
  const genericError = await invalidResponse.json();
  assert.equal(genericError.error.code, 'JOIN_REQUEST_UNAVAILABLE');
  await new Promise((resolve) => setTimeout(resolve, 1100));

  const requestResponse = await fetch(`${baseUrl}/api/rooms/join`, {
    method: 'POST',
    headers: originHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ code: created.joinCode }),
  });
  assert.equal(requestResponse.status, 200);
  const requestCookies = responseCookies(requestResponse);
  const joinRequest = await requestResponse.json();
  assert.equal(joinRequest.status, 'pending');
  const pendingRoomResponse = await fetch(`${baseUrl}/api/rooms/${roomId}`, {
    headers: { Cookie: requestCookies },
  });
  assert.equal(pendingRoomResponse.status, 200);
  const pendingRoom = await pendingRoomResponse.json();
  assert.equal(pendingRoom.room.role, 'pending');
  assert.equal('ownerPhotos' in pendingRoom.room, false, 'pending members receive no photo URLs');

  const pendingPhotoResponse = await fetch(ownerPhotoUrl, { headers: { Cookie: requestCookies } });
  assert.equal(pendingPhotoResponse.status, 403, 'pending member cannot read either photo');
  const pendingUpload = new FormData();
  pendingUpload.append('photo', photo(), 'partner.png');
  const pendingUploadResponse = await fetch(`${baseUrl}/api/rooms/${roomId}/partner-photos`, {
    method: 'POST',
    headers: originHeaders({
      Cookie: requestCookies,
      'X-CSRF-Token': joinRequest.csrfToken,
    }),
    body: pendingUpload,
  });
  assert.equal(pendingUploadResponse.status, 403, 'pending member cannot upload before approval');

  const forbiddenApproval = await fetch(`${baseUrl}/api/rooms/${roomId}/approve`, {
    method: 'POST',
    headers: originHeaders({
      Cookie: requestCookies,
      'X-CSRF-Token': joinRequest.csrfToken,
      'Content-Type': 'application/json',
    }),
    body: '{}',
  });
  assert.equal(forbiddenApproval.status, 403, 'partner cannot approve their own request');

  const approval = await fetch(`${baseUrl}/api/rooms/${roomId}/approve`, {
    method: 'POST',
    headers: originHeaders({
      Cookie: ownerCookie,
      'X-CSRF-Token': ownerCsrf,
      'Content-Type': 'application/json',
    }),
    body: '{}',
  });
  assert.equal(approval.status, 200);
  assert.equal((await approval.json()).room.partnerJoined, true);

  const approvedRoomResponse = await fetch(`${baseUrl}/api/rooms/${roomId}`, {
    headers: { Cookie: requestCookies },
  });
  assert.equal(approvedRoomResponse.status, 200);
  const approvedRoom = await approvedRoomResponse.json();
  assert.equal(approvedRoom.room.role, 'partner');
  assert.equal(approvedRoom.room.ownerPhotos.length, 1);
  const approvedPhoto = await fetch(ownerPhotoUrl, { headers: { Cookie: requestCookies } });
  assert.equal(approvedPhoto.status, 200, 'approved partner can read the creator photo');

  const partnerUpload = new FormData();
  partnerUpload.append('photo', photo(), 'partner.png');
  const completionResponse = await fetch(`${baseUrl}/api/rooms/${roomId}/partner-photos`, {
    method: 'POST',
    headers: originHeaders({
      Cookie: requestCookies,
      'X-CSRF-Token': joinRequest.csrfToken,
    }),
    body: partnerUpload,
  });
  assert.equal(completionResponse.status, 200);
  assert.equal((await completionResponse.json()).room.status, 'completed');

  const completedOwnerRoom = await fetch(`${baseUrl}/api/rooms/${roomId}`, {
    headers: { Cookie: ownerCookie },
  });
  const completed = await completedOwnerRoom.json();
  assert.equal(completed.room.partnerPhotos.length, 1);
  const partnerPhotoResponse = await fetch(`${baseUrl}${completed.room.partnerPhotos[0]}`, {
    headers: { Cookie: ownerCookie },
  });
  assert.equal(partnerPhotoResponse.status, 200, 'creator can read the approved partner photo');

  const staleCodeResponse = await fetch(`${baseUrl}/api/rooms/join`, {
    method: 'POST',
    headers: originHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ code: created.joinCode }),
  });
  assert.equal(staleCodeResponse.status, 404, 'code is invalidated after approval');
  assert.deepEqual((await staleCodeResponse.json()).error, genericError.error);

  const closed = await fetch(`${baseUrl}/api/rooms/${roomId}/close`, {
    method: 'POST',
    headers: originHeaders({
      Cookie: ownerCookie,
      'X-CSRF-Token': ownerCsrf,
      'Content-Type': 'application/json',
    }),
    body: '{}',
  });
  assert.equal(closed.status, 200);
  const closedPhotoResponse = await fetch(ownerPhotoUrl, { headers: { Cookie: ownerCookie } });
  assert.equal(closedPhotoResponse.status, 410, 'closing the room revokes access');
});
