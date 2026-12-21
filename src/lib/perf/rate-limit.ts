import type { D1Database } from "@cloudflare/workers-types";
import { NextResponse } from "next/server";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * D1-backed fixed-window rate limiter (works across Worker isolates on Workers Free).
 * Uses atomic UPSERT in SQLite, bounded cleanup of expired windows, and safe fail-open on D1 error.
 */
export async function checkRateLimit(
  db: D1Database,
  params: { key: string; limit: number; windowSeconds: number }
): Promise<RateLimitResult> {
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = nowSec - (nowSec % params.windowSeconds);
  const retryAfterSeconds = Math.max(1, windowStart + params.windowSeconds - nowSec);

  try {
    const row = await db
      .prepare(
        `INSERT INTO rate_limits (key, window_start, count)
         VALUES (?, ?, 1)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN rate_limits.window_start = excluded.window_start THEN rate_limits.count + 1 ELSE 1 END,
           window_start = excluded.window_start
         RETURNING count`
      )
      .bind(params.key, windowStart)
      .first<{ count: number }>();

    // Bounded cleanup of expired windows (runs ~10% of requests, never touches active window)
    if (nowSec % 10 === 0) {
      const expireBefore = windowStart - params.windowSeconds * 2;
      await db
        .prepare(`DELETE FROM rate_limits WHERE window_start < ?`)
        .bind(expireBefore)
        .run()
        .catch(() => {});
    }

    const count = row?.count ?? 1;
    return {
      allowed: count <= params.limit,
      remaining: Math.max(0, params.limit - count),
      retryAfterSeconds,
    };
  } catch (err) {
    console.error("Rate limit D1 error (failing open):", err instanceof Error ? err.message : err);
    return { allowed: true, remaining: params.limit, retryAfterSeconds };
  }
}

export function rateLimitExceededResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: "Too many requests. Please retry later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    }
  );
}
