"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
export async function saveProfile(f: FormData) {
  const sb = await supabaseServer(); const { data: { user } } = await sb.auth.getUser(); if (!user) throw new Error("not signed in");
  const name = z.string().trim().min(1).max(80).parse(f.get("name")); await sb.from("profiles").update({ display_name: name, updated_at: new Date().toISOString() }).eq("id", user.id); revalidatePath("/account");
}
async function purge(admin: ReturnType<typeof supabaseAdmin>, bucket: string, prefix: string) {
  const { data } = await admin.storage.from(bucket).list(prefix, { limit: 1000 }); if (!data) return;
  const files: string[] = [];
  for (const o of data) { if (o.id) files.push(`${prefix}/${o.name}`); else await purge(admin, bucket, `${prefix}/${o.name}`); }
  if (files.length) await admin.storage.from(bucket).remove(files);
}
export async function deleteAccount(f: FormData) {
  const sb = await supabaseServer(); const { data: { user } } = await sb.auth.getUser(); if (!user?.email) throw new Error("not signed in");
  if (String(f.get("email")).trim().toLowerCase() !== user.email.toLowerCase()) redirect("/account?e=confirm");
  const admin = supabaseAdmin(); const { data: mine } = await admin.from("organization_memberships").select("organization_id,role").eq("user_id", user.id).eq("status", "active");
  const solo: string[] = [];
  for (const m of mine ?? []) { const { count } = await admin.from("organization_memberships").select("*", { count: "exact", head: true }).eq("organization_id", m.organization_id).eq("status", "active");
    if ((count ?? 0) > 1 && m.role === "owner") { const { count: owners } = await admin.from("organization_memberships").select("*", { count: "exact", head: true }).eq("organization_id", m.organization_id).eq("role", "owner").eq("status", "active"); if ((owners ?? 0) < 2) redirect("/account?e=owner"); }
    if ((count ?? 0) <= 1) solo.push(m.organization_id); }
  for (const o of solo) { for (const b of ["scan-imports", "evidence", "reports"]) await purge(admin, b, o); await admin.from("organizations").delete().eq("id", o); }
  await admin.from("audit_logs").insert({ action: "account.deleted", entity_type: "user", entity_id: user.id });
  const { error } = await admin.auth.admin.deleteUser(user.id); if (error) redirect("/account?e=fail");
  await sb.auth.signOut(); redirect("/login");
}
export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/login");
}