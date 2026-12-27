-- Migration 0011: sync_meta key/value table
-- Product create/update/delete and stock transactions bump a per-business
-- `products_cache_version:<businessId>` counter here to invalidate cached
-- product lists. The table was referenced in code but never created, so on a
-- fresh database every product write returned 500 after committing.
CREATE TABLE IF NOT EXISTS sync_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
