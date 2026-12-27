CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  props TEXT,
  site_version_id TEXT,
  created_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_created_at ON shipsite_events(created_at);
