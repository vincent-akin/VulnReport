"use server";
import { createHash, randomBytes } from "crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { quotaError } from "@/lib/entitlements";
import { sendEmail } from "@/lib/email";
const ROLES = ["owner", "admin", "analyst", "reviewer"] as const;
export type InviteState = { link?: string; emailed?: boolean; error?: string } | null;
export async function invite(_p: InviteState, f: FormData): Promise<InviteState> {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("manageMembers", role)) return { error: "Only owners and admins can invite people" };
  const v = z.object({ email: z.string().email().max(200), role: z.enum(ROLES) }).safeParse({ email: String(f.get("email")).trim(), role: f.get("role") });
  if (!v.success) return { error: "Enter a valid email and role" };
  if (v.data.role === "owner" && role !== "owner") return { error: "Only an owner can invite another owner" };
  const token = randomBytes(32).toString("hex");
  const { error } = await sb.from("invitations").insert({ organization_id: orgId, email: v.data.email.toLowerCase(), role: v.data.role, token_hash: createHash("sha256").update(token).digest("hex"), expires_at: new Date(Date.now() + 7 * 864e5).toISOString() });
  if (error) return { error: quotaError(error)?.message ?? "Could not create the invitation" };
  await sb.rpc("write_audit", { p_org: orgId, p_action: "invitation.created", p_type: "invitation", p_id: orgId, p_new: { email: v.data.email, role: v.data.role } });
  const h = await headers(), host = h.get("x-forwarded-host") ?? h.get("host");
  const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? `${host?.startsWith("localhost") ? "http" : "https"}://${host}`}/invite/${token}`;
  const emailed = await sendEmail(v.data.email, "You are invited to VulnReport", `You have been invited to join an organization on VulnReport as ${v.data.role}.\nAccept here (link expires in 7 days): ${link}`);
  return { link, emailed };
}
export async function changeRole(memberId: string, f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("manageMembers", role)) throw new Error("forbidden");
  const to = z.enum(ROLES).parse(f.get("role")); if (to === "owner" && role !== "owner") throw new Error("Only an owner can grant owner");
  const { error } = await sb.from("organization_memberships").update({ role: to }).eq("id", memberId).eq("organization_id", orgId); if (error) throw new Error(error.message);
  await sb.rpc("write_audit", { p_org: orgId, p_action: "member.role_changed", p_type: "membership", p_id: memberId, p_new: { role: to } }); revalidatePath("/members");
}
export async function removeMember(memberId: string) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("manageMembers", role)) throw new Error("forbidden");
  const { error } = await sb.from("organization_memberships").delete().eq("id", memberId).eq("organization_id", orgId); if (error) throw new Error(error.message);
  await sb.rpc("write_audit", { p_org: orgId, p_action: "member.removed", p_type: "membership", p_id: memberId }); revalidatePath("/members");
}
