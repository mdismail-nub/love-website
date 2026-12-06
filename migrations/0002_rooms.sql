-- Private rooms for collaborative photo strips with custom frames and shared audio
CREATE TABLE IF NOT EXISTS rooms (
  room_id TEXT PRIMARY KEY,
  owner_key_hash TEXT NOT NULL,
  partner_key_hash TEXT,
  invite_token_hash TEXT,
  status TEXT NOT NULL DEFAULT 'waiting_for_partner',
  frame_id TEXT NOT NULL DEFAULT 'torn-paper',
  cues_json TEXT NOT NULL,
  bpm INTEGER NOT NULL DEFAULT 96,
  song_type TEXT NOT NULL DEFAULT 'builtin',
  song_name TEXT,
  song_mime TEXT,
  song_duration_sec REAL,
  song_start_sec REAL NOT NULL DEFAULT 0,
  owner_completed_at INTEGER,
  partner_joined_at INTEGER,
  partner_completed_at INTEGER,
  revoked_at INTEGER,
  closed_at INTEGER,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rooms_invite_hash ON rooms(invite_token_hash);
CREATE INDEX IF NOT EXISTS idx_rooms_expires_at ON rooms(expires_at);
