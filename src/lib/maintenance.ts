import "server-only";
import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { chargeAuthorization } from "@/lib/billing/paystack";
import { handleSuccess } from "@/lib/billing/activate";
const DAY = 864e5;
async function ownerEmails(sb: SupabaseClient, org: string) {
  const { data } = await sb.from("organization_memberships").select("user_id").eq("organization_id", org).in("role", ["owner", "admin"]).eq("status", "active");
  const out: string[] = []; for (const m of data ?? []) { const { data: u } = await sb.auth.admin.getUserById(m.user_id); if (u.user?.email) out.push(u.user.email); } return out;
}
export async function runMaintenance(sb: SupabaseClient) {
  const r = { filesRemoved: 0, expired: 0, renewals: 0, renewalsFailed: 0, reminders: 0 }, now = new Date();
  // 1. Retention: delete old report and raw scan files (findings are kept)
  const { data: files } = await sb.rpc("expired_files", { p_limit: 100 }) as { data: { kind: string; ref_id: string; bucket: string; path: string }[] | null };
  for (const bucket of ["reports", "scan-imports"]) {
    const list = (files ?? []).filter(f => f.bucket === bucket); if (!list.length) continue;
    await sb.storage.from(bucket).remove(list.map(f => f.path));
    if (bucket === "reports") await sb.from("reports").delete().in("id", list.map(f => f.ref_id)); else await sb.from("scan_imports").update({ storage_path: null }).in("id", list.map(f => f.ref_id));
    r.filesRemoved += list.length;
  }
  // 2. Expire subscriptions that are past the 3-day grace period
  const { data: exp } = await sb.from("subscriptions").update({ status: "expired" }).eq("status", "active").lt("current_period_end", new Date(now.getTime() - 3 * DAY).toISOString()).select("id"); r.expired = exp?.length ?? 0;
  // 3. Automatic renewals (card on file, one day before the period ends)
  const { data: due } = await sb.from("subscriptions").select("id,organization_id,plan_id,price_version_id").eq("status", "active").eq("provider", "paystack").eq("auto_renew", true).eq("cancel_at_period_end", false).lte("current_period_end", new Date(now.getTime() + DAY).toISOString()).or(`renewal_attempted_at.is.null,renewal_attempted_at.lt.${new Date(now.getTime() - 20 * 3600e3).toISOString()}`).limit(20);
  for (const s of due ?? []) {
    await sb.from("subscriptions").update({ renewal_attempted_at: now.toISOString() }).eq("id", s.id);
    const [{ data: pm }, { data: pv }] = await Promise.all([sb.from("payment_methods").select("authorization_code").eq("organization_id", s.organization_id).maybeSingle(), sb.from("plan_price_versions").select("amount_minor_units,currency").eq("id", s.price_version_id).single()]);
    const emails = await ownerEmails(sb, s.organization_id);
    if (!pm || !pv || !emails[0]) continue;
    const ref = `vr_renew_${randomUUID()}`;
    await sb.from("payments").insert({ organization_id: s.organization_id, plan_id: s.plan_id, price_version_id: s.price_version_id, provider: "paystack", provider_payment_id: ref, amount_minor_units: pv.amount_minor_units, currency: pv.currency, is_renewal: true });
    let ok = false; try { ok = await chargeAuthorization({ email: emails[0], amount: Number(pv.amount_minor_units), currency: pv.currency, reference: ref, authorization_code: pm.authorization_code }); if (ok) await handleSuccess(sb, "paystack", ref); } catch { ok = false; }
    if (ok) r.renewals++; else { r.renewalsFailed++; await sb.from("payments").update({ status: "failed" }).eq("provider_payment_id", ref); await sb.from("audit_logs").insert({ organization_id: s.organization_id, action: "subscription.renewal_failed", entity_type: "subscription", entity_id: s.id });
      for (const e of emails) await sendEmail(e, "VulnReport: your renewal payment failed", "We could not renew your plan automatically. Please open Billing and pay manually before the plan ends to keep your limits."); }
  }
  // 4. Reminders for plans ending within 3 days that will not renew automatically
  const { data: soon } = await sb.from("subscriptions").select("id,organization_id,auto_renew,cancel_at_period_end,current_period_end").eq("status", "active").is("reminded_at", null).gt("current_period_end", now.toISOString()).lte("current_period_end", new Date(now.getTime() + 3 * DAY).toISOString()).limit(50);
  for (const s of soon ?? []) {
    const { data: pm } = await sb.from("payment_methods").select("organization_id").eq("organization_id", s.organization_id).maybeSingle();
    if (s.auto_renew && !s.cancel_at_period_end && pm) continue;
    for (const e of await ownerEmails(sb, s.organization_id)) await sendEmail(e, "VulnReport: your plan ends soon", `Your plan ends on ${new Date(s.current_period_end).toDateString()}. Open Billing to renew and keep your limits.`);
    await sb.from("subscriptions").update({ reminded_at: now.toISOString() }).eq("id", s.id); r.reminders++;
  }
  return r;
}
