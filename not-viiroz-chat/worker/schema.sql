CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS oauth_states (id TEXT PRIMARY KEY, mode TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, mode TEXT NOT NULL, oauth TEXT NOT NULL, checked INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, owner_name TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS assets_owner ON assets(owner_id);
CREATE TABLE IF NOT EXISTS events (seq INTEGER PRIMARY KEY AUTOINCREMENT, webhook_id TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS events_at ON events(at);

-- User-uploaded media stored in D1 (no R2 subscription or binding required).
CREATE TABLE IF NOT EXISTS asset_media (
  asset_id TEXT PRIMARY KEY REFERENCES assets(id) ON DELETE CASCADE,
  byte_size INTEGER NOT NULL CHECK(byte_size > 0 AND byte_size <= 5242880)
);
CREATE TABLE IF NOT EXISTS asset_chunks (
  asset_id TEXT NOT NULL REFERENCES asset_media(asset_id) ON DELETE CASCADE,
  part INTEGER NOT NULL CHECK(part >= 0 AND part < 14),
  data TEXT NOT NULL CHECK(length(data) > 0 AND length(data) <= 524288),
  PRIMARY KEY(asset_id, part)
);
-- 200 MiB of raw media = at most ~267 MiB of Base64, leaving room for other data
-- in D1's 500 MB free-tier database. The transaction prevents concurrent bypass.
CREATE TRIGGER IF NOT EXISTS asset_media_quota
BEFORE INSERT ON asset_media
WHEN (SELECT COALESCE(SUM(byte_size),0) FROM asset_media) + NEW.byte_size > 209715200
BEGIN
  SELECT RAISE(ABORT, 'MEDIA_QUOTA_EXCEEDED');
END;
CREATE TRIGGER IF NOT EXISTS assets_per_user_quota
BEFORE INSERT ON assets
WHEN (SELECT COUNT(*) FROM assets WHERE owner_id=NEW.owner_id) >= 8
BEGIN
  SELECT RAISE(ABORT, 'MEDIA_USER_QUOTA_EXCEEDED');
END;
