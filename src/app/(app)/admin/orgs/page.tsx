import { requirePlatformAdmin } from "@/lib/admin";
import { grantOverride, setOrgStatus } from "../actions";
export default async function Orgs() {
  const { admin } = await requirePlatformAdmin();
  const { data } = await admin.from("organizations").select("id,name,slug,status,created_at").order("created_at", { ascending: false }).limit(100);
  return <div className="view"><h1>Organizations</h1><p style={{ marginBottom: 16 }}>Suspending an organization blocks its members from the app. Every action here is audit-logged.</p>
    {data?.map(o => <div key={o.id} className="card" style={{ marginBottom: 12, display: "grid", gap: 8 }}><b>{o.name} <span className="mono">/{o.slug}</span> · {o.status}</b>
      <form action={setOrgStatus.bind(null, o.id, o.status === "active" ? "suspended" : "active")} style={{ display: "flex", gap: 8, alignItems: "center" }}><label><input type="checkbox" name="confirm" style={{ width: "auto" }} /> confirm</label><button className="btn">{o.status === "active" ? "Suspend" : "Reactivate"}</button></form>
      <form action={grantOverride.bind(null, o.id)} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input name="feature" placeholder="feature key e.g. members" style={{ width: 190 }} required /><input name="limit" type="number" min="0" placeholder="limit" style={{ width: 90 }} required /><input name="days" type="number" min="1" max="365" defaultValue={30} style={{ width: 80 }} /><input name="reason" placeholder="Reason (required)" style={{ width: 220 }} required /><label><input type="checkbox" name="confirm" style={{ width: "auto" }} /> confirm</label><button className="btn">Grant temporary override</button></form></div>)}</div>;
}
