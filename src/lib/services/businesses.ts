import type { D1Database } from "@cloudflare/workers-types";

export interface UserBusinessSummary {
  id: string;
  name: string;
  industry_type: string;
  currency_symbol: string;
  timezone: string;
  status: "active" | "suspended" | "archived";
  role_id: string;
  membership_id: string;
  created_at: string;
}

export async function listUserBusinesses(
  db: D1Database,
  userId: string
): Promise<UserBusinessSummary[]> {
  const res = await db
    .prepare(
      `SELECT b.id, b.name, b.industry_type, b.currency_symbol, b.timezone, b.status,
              bm.role_id, bm.id AS membership_id, b.created_at
       FROM business_memberships bm
       INNER JOIN businesses b ON b.id = bm.business_id
       WHERE bm.user_id = ?
         AND bm.status = 'active'
         AND b.status IN ('active', 'suspended')
       ORDER BY bm.created_at ASC`
    )
    .bind(userId)
    .all<UserBusinessSummary>();

  return res.results ?? [];
}

export async function createBusinessWithOwner(
  db: D1Database,
  userId: string,
  input: {
    name: string;
    industryType?: string;
    currencySymbol?: string;
    timezone?: string;
  }
) {
  const businessId = crypto.randomUUID();
  const membershipId = crypto.randomUUID();
  const industryType = input.industryType ?? "automobile_workshop";
  const currencySymbol = input.currencySymbol ?? "₹";
  const timezone = input.timezone ?? "Asia/Kolkata";

  await db.batch([
    db
      .prepare(
        `INSERT INTO businesses (id, name, industry_type, currency_symbol, timezone, status)
         VALUES (?, ?, ?, ?, ?, 'active')`
      )
      .bind(businessId, input.name, industryType, currencySymbol, timezone),
    db
      .prepare(
        `INSERT INTO business_memberships (id, business_id, user_id, role_id, status)
         VALUES (?, ?, ?, 'role_owner', 'active')`
      )
      .bind(membershipId, businessId, userId),
    db
      .prepare(
        `INSERT INTO business_settings (business_id)
         VALUES (?)`
      )
      .bind(businessId),
  ]);

  return {
    business: {
      id: businessId,
      name: input.name,
      industry_type: industryType,
      currency_symbol: currencySymbol,
      timezone,
      status: "active" as const,
    },
    membership: {
      id: membershipId,
      business_id: businessId,
      user_id: userId,
      role_id: "role_owner" as const,
      status: "active" as const,
    },
  };
}
