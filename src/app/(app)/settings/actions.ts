"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { assertFeature } from "@/lib/entitlements";
import { allowed } from "@/lib/permissions";
export async function saveBranding(f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("manageMembers", role)) throw new Error("forbidden"); await assertFeature(sb, orgId, "report_branding");
  const v = z.object({ name: z.string().trim().max(80), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), footer: z.string().trim().max(200) }).parse({ name: f.get("name") ?? "", color: f.get("color"), footer: f.get("footer") ?? "" });
  const { error } = await sb.from("org_branding").upsert({ organization_id: orgId, brand_name: v.name || null, accent_color: v.color, footer_text: v.footer || null, updated_at: new Date().toISOString() }); if (error) throw new Error("Could not save branding");
  await sb.rpc("write_audit", { p_org: orgId, p_action: "branding.updated", p_type: "organization", p_id: orgId }); revalidatePath("/settings/branding");
}
export async function grantSupport(f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (role !== "owner") throw new Error("Only an owner can grant support access");
  const v = z.object({ reason: z.string().trim().min(5).max(300), hours: z.coerce.number().int().min(1).max(168) }).parse({ reason: f.get("reason"), hours: f.get("hours") });
  const { data, error } = await sb.from("support_grants").insert({ organization_id: orgId, reason: v.reason, expires_at: new Date(Date.now() + v.hours * 3600e3).toISOString() }).select("id").single(); if (error) throw new Error("Could not create the grant");
  await sb.rpc("write_audit", { p_org: orgId, p_action: "support.granted", p_type: "support_grant", p_id: data.id, p_new: { hours: v.hours } }); revalidatePath("/settings/support");
}
export async function revokeSupport(id: string) {
  const { sb, orgId, role } = await currentOrg(); if (role !== "owner") throw new Error("Only an owner can revoke support access");
  await sb.from("support_grants").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("organization_id", orgId);
  await sb.rpc("write_audit", { p_org: orgId, p_action: "support.revoked", p_type: "support_grant", p_id: id }); revalidatePath("/settings/support");
}
