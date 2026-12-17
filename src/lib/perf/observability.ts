export interface ApiMetricEvent {
  route: string;
  businessId?: string;
  durationMs: number;
  cacheHit?: boolean;
  rateLimited?: boolean;
  status: number;
}

/**
 * Structured performance logger. Never logs tokens, passwords, or PII.
 */
export function logApiMetric(event: ApiMetricEvent): void {
  console.info(
    JSON.stringify({
      type: "api_metric",
      route: event.route,
      businessId: event.businessId ?? "anonymous",
      durationMs: Math.round(event.durationMs),
      cacheHit: event.cacheHit ?? false,
      rateLimited: event.rateLimited ?? false,
      status: event.status,
      ts: new Date().toISOString(),
    })
  );
}
