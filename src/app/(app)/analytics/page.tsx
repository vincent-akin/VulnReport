import { currentOrg } from "@/lib/org";
import { entitlement } from "@/lib/entitlements";
import { computeAnalytics } from "@/lib/analytics";
const COL: Record<string, string> = { critical: "var(--c)", high: "var(--h)", medium: "var(--m)", low: "var(--l)", info: "var(--mu)" };
export default async function Analytics() {
  const { sb, orgId } = await currentOrg(); const ent = await entitlement(sb, orgId, "advanced_analytics");
  if (!ent.enabled) return <div className="view"><h1>Analytics</h1><p>Advanced analytics is available on the Professional and Team plans. See Billing.</p></div>;
  const { data: fs } = await sb.from("findings").select("id,severity,status,created_at,assets(ip)").limit(5000); const { data: ev } = await sb.from("finding_events").select("finding_id,to_status,created_at").limit(10000);
  const a = computeAnalytics((fs ?? []).map(f => ({ id: f.id, severity: f.severity, status: f.status, created_at: f.created_at, host: (f.assets as unknown as { ip: string }).ip })), ev ?? []);
  const max = Math.max(1, ...a.weeks.map(w => Object.values(w.counts).reduce((x, y) => x + y, 0)));
  return <div className="view"><h1>Analytics</h1><div className="grid" style={{ marginTop: 16 }}>
    <div className="card"><h2>Mean time to remediate</h2><h1>{a.mttrDays ?? "n/a"}{a.mttrDays != null && " days"}</h1><p>Across {a.remediatedCount} remediated findings</p></div>
    <div className="card"><h2>Open findings by age</h2>{a.ageBuckets.map(b => <p key={b.label}>{b.label}: <b style={{ color: "var(--tx)" }}>{b.count}</b></p>)}</div>
    <div className="card"><h2>Most exposed hosts</h2>{a.topHosts.map(([h, n]) => <p key={h}>{h}: <b style={{ color: "var(--tx)" }}>{n}</b></p>)}{!a.topHosts.length && <p>No open findings.</p>}</div></div>
    <div className="card" style={{ marginTop: 16 }}><h2>New findings per week</h2><svg viewBox="0 0 480 140" role="img" aria-label="New findings per week by severity" style={{ width: "100%" }}>{a.weeks.map((w, i) => { let y = 120; return <g key={i}>{Object.entries(w.counts).map(([s, n]) => { const h = n / max * 100; y -= h; return n ? <rect key={s} x={i * 40 + 6} y={y} width={28} height={h} fill={COL[s]} rx={3} /> : null; })}<text x={i * 40 + 20} y={136} fontSize="8" textAnchor="middle" fill="var(--mu)">{w.start.toISOString().slice(5, 10)}</text></g>; })}</svg></div></div>;
}
