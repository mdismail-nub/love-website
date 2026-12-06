import type { FrameId } from './frames';
import type { RoomData } from '../types/session';

export type ApiErrorCode =
  | 'JOIN_REQUEST_UNAVAILABLE'
  | 'INVALID_ROOM'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'ROOM_CLOSED'
  | 'EXPIRED'
  | 'NO_JOIN_REQUEST'
  | 'ALREADY_COMPLETED'
  | 'INVALID_PHOTO'
  | 'STORAGE_UNAVAILABLE'
  | 'SECURITY_NOT_CONFIGURED'
  | 'CSRF_INVALID'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const payload = (await response.json()) as { error?: { code?: string; message?: string } };
    return new ApiError(
      (payload.error?.code as ApiErrorCode) || 'UNKNOWN',
      payload.error?.message || 'Something went wrong. Please try again.',
      response.status,
    );
  } catch {
    return new ApiError(
      response.status >= 500 ? 'STORAGE_UNAVAILABLE' : 'UNKNOWN',
      'Could not complete the request. Please check your connection and try again.',
      response.status,
    );
  }
}

async function sendJson<T>(url: string, body: unknown, csrfToken?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Unable to reach the server. Check your connection and try again.', 0);
  }
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as T;
}

export async function createRoom(params: {
  photo: Blob;
  frameId: FrameId;
  frameText?: Record<string, string>;
}): Promise<{ room: RoomData; joinCode: string; csrfToken: string; codeExpiresAt: number }> {
  const formData = new FormData();
  formData.append('photo', params.photo, 'creator.jpg');
  formData.append('frameId', params.frameId);
  if (params.frameText) {
    formData.append('frameText', JSON.stringify(params.frameText));
  }

  let response: Response;
  try {
    response = await fetch('/api/rooms', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      body: formData,
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Unable to reach the server. Check your connection and try again.', 0);
  }
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as {
    room: RoomData;
    joinCode: string;
    csrfToken: string;
    codeExpiresAt: number;
  };
}

export async function joinRoom(code: string): Promise<{
  roomId: string;
  status: 'pending';
  csrfToken: string;
  message: string;
}> {
  return sendJson('/api/rooms/join', { code });
}

export async function fetchRoom(roomId: string): Promise<{ room: RoomData; csrfToken: string | null }> {
  let response: Response;
  try {
    response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, {
      credentials: 'same-origin',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Could not load the private room right now.', 0);
  }
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as { room: RoomData; csrfToken: string | null };
}

export async function submitPartnerPhoto(
  roomId: string,
  photo: Blob,
  csrfToken: string,
): Promise<RoomData> {
  const formData = new FormData();
  formData.append('photo', photo, 'partner.jpg');

  let response: Response;
  try {
    response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/partner-photos`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'X-CSRF-Token': csrfToken },
      body: formData,
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Unable to reach the server. Your photo remains on this device; please try again.', 0);
  }
  if (!response.ok) throw await parseError(response);
  const data = (await response.json()) as { room: RoomData };
  return data.room;
}

export async function approveJoinRequest(roomId: string, csrfToken: string): Promise<RoomData> {
  const data = await sendJson<{ room: RoomData }>(
    `/api/rooms/${encodeURIComponent(roomId)}/approve`,
    {},
    csrfToken,
  );
  return data.room;
}

export async function rejectJoinRequest(roomId: string, csrfToken: string): Promise<RoomData> {
  const data = await sendJson<{ room: RoomData }>(
    `/api/rooms/${encodeURIComponent(roomId)}/reject`,
    {},
    csrfToken,
  );
  return data.room;
}

export async function revokeRoomCode(roomId: string, csrfToken: string): Promise<RoomData> {
  const data = await sendJson<{ room: RoomData }>(
    `/api/rooms/${encodeURIComponent(roomId)}/revoke`,
    {},
    csrfToken,
  );
  return data.room;
}

export async function closeRoom(roomId: string, csrfToken: string): Promise<void> {
  await sendJson(`/api/rooms/${encodeURIComponent(roomId)}/close`, {}, csrfToken);
}

export async function fetchProtectedObjectUrl(url: string): Promise<string> {
  const resource = new URL(url, window.location.origin);
  if (resource.origin !== window.location.origin || !resource.pathname.startsWith('/api/rooms/')) {
    throw new Error('The requested room photo URL is not a same-origin protected resource.');
  }
  let response: Response;
  try {
    response = await fetch(resource, {
      credentials: 'same-origin',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Could not load a private room photo.', 0);
  }
  if (!response.ok) throw await parseError(response);
  return URL.createObjectURL(await response.blob());
}
