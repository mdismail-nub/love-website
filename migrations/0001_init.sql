-- Initial schema for other half collaborative photo-strip sessions
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'waiting_for_friend',
  cues_json TEXT NOT NULL,
  bpm INTEGER NOT NULL DEFAULT 96,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
