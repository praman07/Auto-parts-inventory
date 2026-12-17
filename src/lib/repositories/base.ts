import type { D1Database } from "@cloudflare/workers-types";
import type { TenantContext } from "../tenant-context";

/**
 * Base class for all tenant-scoped D1 repositories.
 * Every query MUST filter by `this.businessId`.
 */
export abstract class TenantScopedRepository {
  protected readonly db: D1Database;
  protected readonly ctx: TenantContext;

  constructor(db: D1Database, ctx: TenantContext) {
    if (!ctx.businessId) {
      throw new Error("TenantScopedRepository requires a valid businessId");
    }
    this.db = db;
    this.ctx = ctx;
  }

  protected get businessId(): string {
    return this.ctx.businessId;
  }
}
