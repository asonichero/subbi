-- Subbi's push server: a phone's push address and a time to ping it, a row each. Nothing else is kept.
CREATE TABLE IF NOT EXISTS pings (endpoint TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS pings_at ON pings (at);
CREATE INDEX IF NOT EXISTS pings_endpoint ON pings (endpoint);
