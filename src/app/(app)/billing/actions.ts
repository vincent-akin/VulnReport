"use server";
import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { activeProvider } from "@/lib/billing/providers";
import { supabaseAdmin } from "@/lib/supabase/admin";
export async function checkout(f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("manageMembers", role)) throw new Error("Only owners and admins can manage billing");
  const v = z.object({ plan: z.string().uuid(), coupon: z.string().trim().max(40).optional() }).parse({ plan: f.get("plan"), coupon: String(f.get("coupon") ?? "") || undefined });
  const { data: { user } } = await sb.auth.getUser(); if (!user?.email) throw new Error("not signed in");
  const now = new Date().toISOString();
  const [{ data: price }, { data: plan }] = await Promise.all([
    sb.from("plan_price_versions").select("id,currency,amount_minor_units").eq("plan_id", v.plan).lte("effective_from", now).or(`effective_until.is.null,effective_until.gt.${now}`).order("effective_from", { ascending: false }).limit(1).maybeSingle(),
    sb.from("plans").select("name").eq("id", v.plan).maybeSingle()]);
  if (!price || !plan || price.amount_minor_units <= 0) throw new Error("This plan cannot be purchased");
  const admin = supabaseAdmin(); let amount = Number(price.amount_minor_units), couponId: string | null = null, discount = 0;
  if (v.coupon) { const { data, error } = await admin.rpc("quote_coupon", { p_code: v.coupon, p_plan: v.plan, p_amount: amount, p_org: orgId }); const q = (data as { out_coupon_id: string; final_amount: number; discount_amount: number }[] | null)?.[0]; if (error || !q) throw new Error("That coupon is not valid"); amount = Number(q.final_amount); couponId = q.out_coupon_id; discount = Number(q.discount_amount); }
  const prov = activeProvider(), reference = `vr_${randomUUID()}`;
  const { error } = await admin.from("payments").insert({ organization_id: orgId, plan_id: v.plan, price_version_id: price.id, provider: prov.id, provider_payment_id: reference, amount_minor_units: amount, currency: price.currency, coupon_id: couponId, discount_minor_units: discount });
  if (error) throw new Error("Could not start checkout");
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  redirect(await prov.init({ email: user.email, amount, currency: price.currency, reference, callbackUrl: `${site}/billing?paid=1`, title: `VulnReport ${plan.name}` }));
}
export async function setRenewal(on: boolean) {
  const { orgId, role } = await currentOrg(); if (!allowed("manageMembers", role)) throw new Error("forbidden");
  const admin = supabaseAdmin(); await admin.from("subscriptions").update({ auto_renew: on, cancel_at_period_end: !on }).eq("organization_id", orgId).eq("status", "active");
  await admin.from("audit_logs").insert({ organization_id: orgId, action: on ? "subscription.renewal_resumed" : "subscription.renewal_cancelled", entity_type: "subscription" });
  revalidatePath("/billing");
}
