export interface Env {
  DB: D1Database;
  PHOTOS_BUCKET: R2Bucket;
  SESSION_TTL_DAYS?: string;
  ROOM_CODE_SECRET?: string;
}
