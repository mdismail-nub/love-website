import type { Env } from '../lib/types';
import { jsonResponse, errorResponse } from '../lib/security';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    await env.DB.prepare('SELECT 1').first();
    // Verify R2 binding exists
    if (!env.PHOTOS_BUCKET) {
      return errorResponse('STORAGE_UNAVAILABLE', 'Photo storage is not configured.', 503);
    }
    return jsonResponse({ ok: true });
  } catch {
    return errorResponse('STORAGE_UNAVAILABLE', 'Database is temporarily unavailable.', 503);
  }
};
