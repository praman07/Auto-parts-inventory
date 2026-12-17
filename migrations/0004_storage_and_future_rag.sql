-- Migration 0004: R2 Object Metadata & Future RAG Schema (Inactive until Stage 13)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS r2_objects (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  object_key TEXT NOT NULL UNIQUE,
  file_type TEXT NOT NULL CHECK (file_type IN ('product_image', 'workshop_doc', 'customer_attachment', 'invoice', 'knowledge_doc')),
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  uploaded_by TEXT REFERENCES user(id) ON DELETE SET NULL,
  access_level TEXT NOT NULL DEFAULT 'private' CHECK (access_level IN ('private', 'business', 'public_signed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_r2_biz_type ON r2_objects(business_id, file_type);

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  r2_object_id TEXT NOT NULL REFERENCES r2_objects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  embedding_model TEXT,
  embedding_dimensions INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, id)
);

CREATE TABLE IF NOT EXISTS document_chunks (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  vector_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (business_id, document_id) REFERENCES knowledge_documents(business_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS document_ingestion_jobs (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (business_id, document_id) REFERENCES knowledge_documents(business_id, id) ON DELETE CASCADE
);
