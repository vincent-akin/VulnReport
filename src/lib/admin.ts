import "server-only";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
// Platform-admin check runs on the server against trusted data, never a client flag.
export async function requirePlatformAdmin() {
  const sb = await supabaseServer(); const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.rpc("is_platform_admin");
  if (!user || data !== true) notFound();
  return { admin: supabaseAdmin(), userId: user.id };
}
export async function adminAudit(admin: ReturnType<typeof supabaseAdmin>, userId: string, action: string, type: string, id: string | null, orgId: string | null, vals: object) {
  await admin.from("audit_logs").insert({ organization_id: orgId, actor_id: userId, action, entity_type: type, entity_id: id, new_values: vals });
}
