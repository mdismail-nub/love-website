import type { Env } from './types';

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const POSE_COUNT = 4;
export const DEFAULT_TTL_DAYS = 7;

const TOKEN_REGEX = /^[A-Za-z0-9_-]{24,64}$/;

/**
 * Generate a cryptographically random, URL-safe, unguessable token (192 bits -> 32 base64url chars).
 */
export function generateShareToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function isValidTokenFormat(token: string | undefined): token is string {
  return typeof token === 'string' && TOKEN_REGEX.test(token);
}

export function parseTtlMs(ttlDaysRaw?: string): number {
  const parsed = Number(ttlDaysRaw);
  const days = Number.isFinite(parsed) && parsed > 0 && parsed <= 90 ? parsed : DEFAULT_TTL_DAYS;
  return Math.floor(days * 24 * 60 * 60 * 1000);
}

export function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...extraHeaders,
    },
  });
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin || origin !== new URL(request.url).origin) return false;
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  return !fetchSite || fetchSite === 'same-origin';
}

export function errorResponse(code: string, message: string, status: number): Response {
  return jsonResponse({ error: { code, message } }, status);
}

/**
 * Validate image magic bytes (JPEG, PNG, or WebP) so untrusted uploads cannot disguise arbitrary payloads.
 */
export function detectImageMime(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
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
  // WebP: RIFF....WEBP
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

export function r2PhotoKey(token: string, side: 'creator' | 'friend', index: number): string {
  return `sessions/${token}/${side}/${index}`;
}

export interface ValidatedPhoto {
  bytes: Uint8Array;
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
}

export async function extractValidatedPhoto(formData: FormData, field = 'photo'): Promise<ValidatedPhoto> {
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
