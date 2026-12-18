import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/admin";
export default async function Admin() {
  const { admin } = await requirePlatformAdmin(); const c = async (t: string, q?: (x: any) => any) => (await (q ? q(admin.from(t).select("*", { count: "exact", head: true })) : admin.from(t).select("*", { count: "exact", head: true }))).count ?? 0;
  const [orgs, users, subs, failed, queued] = await Promise.all([c("organizations"), c("profiles"), c("subscriptions", x => x.eq("status", "active")), c("jobs", x => x.eq("status", "failed")), c("jobs", x => x.eq("status", "queued"))]);
  return <div className="view"><h1>Platform admin</h1><p style={{ marginBottom: 16 }}>Metadata only. Customer findings, evidence and reports are not accessible from here.</p>
    <div className="grid">{[["Organizations", orgs], ["Users", users], ["Active subscriptions", subs], ["Queued jobs", queued], ["Failed jobs", failed]].map(([l, n]) => <div key={l as string} className="card"><p>{l}</p><h1>{n}</h1></div>)}</div>
    <div style={{ display: "flex", gap: 10, marginTop: 16 }}><Link className="btn" href="/admin/plans">Plans</Link><Link className="btn" href="/admin/orgs">Organizations</Link><Link className="btn" href="/admin/jobs">Jobs</Link><Link className="btn" href="/admin/coupons">Coupons</Link><Link className="btn" href="/admin/announcements">Announcements</Link><Link className="btn" href="/admin/support">Support access</Link></div></div>;
}
