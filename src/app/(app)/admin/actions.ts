"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAudit, requirePlatformAdmin } from "@/lib/admin";
const need = (f: FormData) => { if (f.get("confirm") !== "on") throw new Error("Tick the confirmation box to proceed"); };
export async function setEntitlement(planId: string, featureKey: string, f: FormData) {
  const { admin, userId } = await requirePlatformAdmin(); need(f);
  const lim = String(f.get("limit") ?? "").trim(), enabled = f.get("enabled") === "on";
  const v = z.object({ limit: z.number().int().min(0).max(1_000_000).nullable() }).parse({ limit: lim === "" ? null : Number(lim) });
  await admin.from("plan_entitlements").update({ enabled, limit_value: v.limit }).eq("plan_id", planId).eq("feature_key", featureKey);
  await adminAudit(admin, userId, "plan.entitlement_changed", "plan", planId, null, { featureKey, enabled, limit: v.limit }); revalidatePath("/admin/plans");
}
export async function addPrice(planId: string, f: FormData) {
  const { admin, userId } = await requirePlatformAdmin(); need(f);
  const v = z.object({ amount: z.coerce.number().min(0).max(100_000_000), interval: z.enum(["month", "year"]), currency: z.string().length(3).toUpperCase() }).parse({ amount: f.get("amount"), interval: f.get("interval"), currency: f.get("currency") });
  const now = new Date().toISOString();
  await admin.from("plan_price_versions").update({ effective_until: now }).eq("plan_id", planId).is("effective_until", null); // old subscriptions keep their price_version_id
  await admin.from("plan_price_versions").insert({ plan_id: planId, currency: v.currency, amount_minor_units: Math.round(v.amount * 100), billing_interval: v.interval, effective_from: now });
  await adminAudit(admin, userId, "plan.price_versioned", "plan", planId, null, v); revalidatePath("/admin/plans");
}
export async function setOrgStatus(orgId: string, status: "active" | "suspended", f: FormData) {
  const { admin, userId } = await requirePlatformAdmin(); need(f); z.enum(["active", "suspended"]).parse(status);
  await admin.from("organizations").update({ status }).eq("id", orgId);
  await adminAudit(admin, userId, "organization.status_changed", "organization", orgId, orgId, { status }); revalidatePath("/admin/orgs");
}
export async function retryJob(jobId: string) {
  const { admin, userId } = await requirePlatformAdmin();
  const { data: j } = await admin.from("jobs").update({ status: "queued", attempts: 0, locked_at: null, run_after: new Date().toISOString() }).eq("id", jobId).eq("status", "failed").select("organization_id").maybeSingle();
  await adminAudit(admin, userId, "job.retried", "job", jobId, j?.organization_id ?? null, {}); revalidatePath("/admin/jobs");
}
export async function grantOverride(orgId: string, f: FormData) {
  const { admin, userId } = await requirePlatformAdmin(); need(f);
  const v = z.object({ feature: z.string().min(2).max(60), limit: z.coerce.number().int().min(0), reason: z.string().min(5).max(300), days: z.coerce.number().int().min(1).max(365) }).parse({ feature: f.get("feature"), limit: f.get("limit"), reason: f.get("reason"), days: f.get("days") });
  await admin.from("entitlement_overrides").insert({ organization_id: orgId, feature_key: v.feature, override_value: { enabled: true, limit: v.limit }, reason: v.reason, created_by: userId, expires_at: new Date(Date.now() + v.days * 864e5).toISOString() });
  await adminAudit(admin, userId, "entitlement.override_granted", "organization", orgId, orgId, v); revalidatePath("/admin/orgs");
}
