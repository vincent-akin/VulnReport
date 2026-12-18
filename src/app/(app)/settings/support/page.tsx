import { currentOrg } from "@/lib/org";
import { grantSupport, revokeSupport } from "../actions";
export default async function Page() {
  const { sb, role } = await currentOrg(); const { data } = await sb.from("support_grants").select("id,reason,expires_at,revoked_at").order("created_at", { ascending: false }).limit(20);
  const active = (g: { expires_at: string; revoked_at: string | null }) => !g.revoked_at && new Date(g.expires_at) > new Date();
  return <div className="view"><h1>Support access</h1><p style={{ marginBottom: 16 }}>Support can see finding titles, severities and statuses, never evidence files or reports. Access ends automatically, and every view appears in your audit log.</p>
    {role === "owner" ? <form action={grantSupport} className="card" style={{ display: "grid", gap: 8, maxWidth: 480, marginBottom: 16 }}><input name="reason" placeholder="Reason (for example ticket number)" required /><input name="hours" type="number" min={1} max={168} defaultValue={24} /><button className="btn" style={{ justifySelf: "start" }}>Grant access</button></form> : <p>Only an owner can grant access.</p>}
    <div className="card">{data?.map(g => <p key={g.id}>{g.reason} · {active(g) ? `active until ${new Date(g.expires_at).toLocaleString()}` : g.revoked_at ? "revoked" : "expired"} {role === "owner" && active(g) && <form action={revokeSupport.bind(null, g.id)} style={{ display: "inline" }}><button className="btn">Revoke</button></form>}</p>)}{!data?.length && <p>No grants.</p>}</div></div>;
}
