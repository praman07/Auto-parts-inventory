import type { D1Database } from "@cloudflare/workers-types";
import type { TenantContext } from "../tenant-context";

/**
 * Stage 13 — Future RAG Ingestion Boundary (Inactive until Vectorize/Workers AI activation).
 * Stores document ownership in D1 and enqueues async ingestion jobs.
 */
export async function createKnowledgeDocumentRecord(params: {
  db: D1Database;
  ctx: TenantContext;
  r2ObjectId: string;
  title: string;
}) {
  const docId = crypto.randomUUID();
  const jobId = crypto.randomUUID();

  await params.db.batch([
    params.db
      .prepare(
        `INSERT INTO knowledge_documents (id, business_id, r2_object_id, title, processing_status)
         VALUES (?, ?, ?, ?, 'pending')`
      )
      .bind(docId, params.ctx.businessId, params.r2ObjectId, params.title),
    params.db
      .prepare(
        `INSERT INTO document_ingestion_jobs (id, business_id, document_id, status)
         VALUES (?, ?, ?, 'queued')`
      )
      .bind(jobId, params.ctx.businessId, docId),
  ]);

  return { docId, jobId, status: "queued" as const };
}
