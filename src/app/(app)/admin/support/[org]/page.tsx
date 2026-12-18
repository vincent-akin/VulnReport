import { notFound } from "next/navigation";
import { adminAudit, requirePlatformAdmin } from "@/lib/admin";
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params; if (!/^[0-9a-f-]{36}$/.test(org)) notFound();
  const { admin, userId } = await requirePlatformAdmin();
  const { data: g } = await admin.from("support_grants").select("id,reason,expires_at").eq("organization_id", org).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("expires_at", { ascending: false }).limit(1).maybeSingle();
  if (!g) notFound(); // no active grant: no access
  await adminAudit(admin, userId, "support.accessed", "organization", org, org, { grant_id: g.id }); // visible to the customer
  const { data: fs } = await admin.from("findings").select("id,title,severity,status,assets(ip)").eq("organization_id", org).order("created_at", { ascending: false }).limit(100);
  return <div className="view"><h1>Support view (read only)</h1><p style={{ marginBottom: 16 }}>Granted until {new Date(g.expires_at).toLocaleString()}: {g.reason}. Evidence files and generated reports are not shown.</p><div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Finding</th><th>Host</th><th>Severity</th><th>Status</th></tr></thead><tbody>{fs?.map(f => <tr key={f.id}><td>{f.title}</td><td>{(f.assets as unknown as { ip: string }).ip}</td><td>{f.severity}</td><td>{f.status}</td></tr>)}</tbody></table></div></div>;
}
