import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
export default async function Audit() {
  const { sb, role } = await currentOrg();
  if (!allowed("manageMembers", role)) return <div className="view"><h1>Audit log</h1><p>Only owners and admins can view the audit log.</p></div>;
  const { data } = await sb.from("audit_logs").select("id,action,entity_type,created_at,new_values").order("created_at", { ascending: false }).limit(100);
  return <div className="view"><h1>Audit log</h1><p style={{ marginBottom: 16 }}>Entries are append-only. Users cannot edit or delete them.</p><div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>When</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead><tbody>{data?.map(a => <tr key={a.id}><td>{new Date(a.created_at).toLocaleString()}</td><td>{a.action}</td><td>{a.entity_type}</td><td className="mono" style={{ fontSize: 12 }}>{a.new_values ? JSON.stringify(a.new_values) : ""}</td></tr>)}{!data?.length && <tr><td colSpan={4}>No entries.</td></tr>}</tbody></table></div></div>;
}
