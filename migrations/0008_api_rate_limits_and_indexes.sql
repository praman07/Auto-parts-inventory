-- Migration 0008: D1-backed rate limits & composite query performance indexes
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sales_biz_status_created
ON sales(business_id, status, created_at DESC);
