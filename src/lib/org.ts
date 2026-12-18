import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import type { Role } from "@/lib/permissions";
export async function currentOrg() {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("organization_memberships").select("organization_id, role, organizations(name,status)").eq("status", "active").order("joined_at").limit(1).maybeSingle();
  if (error) { console.error("currentOrg lookup failed:", error.code, error.message); throw new Error(`Could not load your workspace (${error.code ?? "error"}: ${error.message}). Check that all migrations ran.`); }
  if (!data) redirect("/onboarding");
  const org = data.organizations as unknown as { name: string; status: string } | null;
  if (!org) throw new Error("Your membership exists but the organization is not readable. Run migrations 0001 to 0010 and check Row Level Security policies.");
  if (org.status !== "active") redirect("/suspended");
  return { sb, orgId: data.organization_id as string, role: data.role as Role, orgName: org.name };
}
