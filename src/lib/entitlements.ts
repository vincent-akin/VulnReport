import type { SupabaseClient } from "@supabase/supabase-js";
// Single server-side entitlement service. All plan checks go through here.
export async function entitlement(sb: SupabaseClient, orgId: string, feature: string) {
  const { data } = await sb.rpc("org_entitlement", { p_org: orgId, p_feature: feature });
  const r = (data as { enabled: boolean; limit_value: number | null }[] | null)?.[0];
  return r ? { enabled: r.enabled, limit: r.limit_value } : { enabled: false, limit: null };
}
export async function assertFeature(sb: SupabaseClient, orgId: string, feature: string) {
  if (!(await entitlement(sb, orgId, feature)).enabled) throw new Error("Your plan does not include this. Upgrade under Billing.");
}
export async function assertUnder(sb: SupabaseClient, orgId: string, feature: string, used: number, adding = 1) {
  const e = await entitlement(sb, orgId, feature);
  if (!e.enabled) throw new Error("Your plan does not include this. Upgrade under Billing.");
  if (e.limit != null && used + adding > e.limit) throw new Error(`Plan limit reached (${e.limit}). Upgrade under Billing.`);
}
export const quotaError = (e: { message: string } | null) => (e?.message.includes("quota_exceeded") ? new Error(e.message.split("quota_exceeded:")[1].trim() + ". Upgrade under Billing.") : null);
export const monthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString(); };
