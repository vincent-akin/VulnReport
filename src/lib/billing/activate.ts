import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { periodEnd } from "./paystack";
import { providers, type ProviderId } from "./providers";
// Shared by every provider's webhook: confirm with the provider, check the amount, then activate or extend the plan.
export async function handleSuccess(sb: SupabaseClient, provider: ProviderId, reference: string, hint?: string) {
  const { data: pay } = await sb.from("payments").select("id,organization_id,plan_id,price_version_id,amount_minor_units,currency,status,coupon_id,is_renewal").eq("provider_payment_id", reference).eq("provider", provider).maybeSingle();
  if (!pay || pay.status === "success") return "ignored";
  const v = await providers[provider].verify(reference, hint);
  if (!v.ok || v.amount !== Number(pay.amount_minor_units) || v.currency.toUpperCase() !== pay.currency.toUpperCase()) { await sb.from("payments").update({ status: "failed" }).eq("id", pay.id); return "mismatch"; }
  const { data: price } = await sb.from("plan_price_versions").select("billing_interval").eq("id", pay.price_version_id).single();
  const interval = price?.billing_interval === "year" ? "year" : "month", now = new Date();
  const { data: cur } = await sb.from("subscriptions").select("id,plan_id,current_period_end").eq("organization_id", pay.organization_id).eq("status", "active").maybeSingle();
  let subId: string | undefined;
  if (cur && cur.plan_id === pay.plan_id) { // renewal or repeat purchase of the same plan: extend from the current end
    const start = cur.current_period_end && new Date(cur.current_period_end) > now ? new Date(cur.current_period_end) : now;
    await sb.from("subscriptions").update({ current_period_start: start.toISOString(), current_period_end: periodEnd(start, interval).toISOString(), reminded_at: null, updated_at: now.toISOString() }).eq("id", cur.id); subId = cur.id;
  } else { // new plan: replaces the old one immediately (no proration)
    if (cur) await sb.from("subscriptions").update({ status: "expired" }).eq("id", cur.id);
    const { data: s } = await sb.from("subscriptions").insert({ organization_id: pay.organization_id, plan_id: pay.plan_id, price_version_id: pay.price_version_id, provider, provider_subscription_id: reference, status: "active", current_period_start: now.toISOString(), current_period_end: periodEnd(now, interval).toISOString() }).select("id").single(); subId = s?.id;
  }
  await sb.from("payments").update({ status: "success", subscription_id: subId }).eq("id", pay.id);
  if (v.authorization) await sb.from("payment_methods").upsert({ organization_id: pay.organization_id, provider, authorization_code: v.authorization.code, last4: v.authorization.last4, card_type: v.authorization.card_type, exp_month: v.authorization.exp_month, exp_year: v.authorization.exp_year, updated_at: now.toISOString() });
  if (pay.coupon_id) await sb.rpc("redeem_coupon", { p_coupon: pay.coupon_id, p_org: pay.organization_id, p_payment: pay.id });
  await sb.from("audit_logs").insert({ organization_id: pay.organization_id, action: pay.is_renewal ? "subscription.renewed" : "subscription.activated", entity_type: "subscription", entity_id: subId, new_values: { plan_id: pay.plan_id, provider } });
  return "activated";
}
export async function handleFailure(sb: SupabaseClient, provider: ProviderId, reference: string) {
  const { data: pay } = await sb.from("payments").update({ status: "failed" }).eq("provider_payment_id", reference).eq("provider", provider).eq("status", "pending").select("organization_id,is_renewal").maybeSingle();
  if (pay) await sb.from("audit_logs").insert({ organization_id: pay.organization_id, action: pay.is_renewal ? "subscription.renewal_failed" : "payment.failed", entity_type: "payment" });
}
