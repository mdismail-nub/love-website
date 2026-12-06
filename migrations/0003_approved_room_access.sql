ALTER TABLE rooms ADD COLUMN code_hash TEXT;
ALTER TABLE rooms ADD COLUMN code_expires_at INTEGER;
ALTER TABLE rooms ADD COLUMN owner_session_hash TEXT;
ALTER TABLE rooms ADD COLUMN pending_session_hash TEXT;
ALTER TABLE rooms ADD COLUMN partner_session_hash TEXT;
ALTER TABLE rooms ADD COLUMN join_status TEXT NOT NULL DEFAULT 'none';

CREATE UNIQUE INDEX IF NOT EXISTS idx_rooms_code_hash ON rooms(code_hash) WHERE code_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rooms_code_expires_at ON rooms(code_expires_at);

CREATE TABLE IF NOT EXISTS room_join_attempts (
  scope_hash TEXT PRIMARY KEY,
  failures INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
