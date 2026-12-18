import Link from "next/link";
import CountUp from "@/components/CountUp";
import Orb from "@/components/Orb";
import { currentOrg } from "@/lib/org";
const SEV: [string, string][] = [["critical", "--c"], ["high", "--h"], ["medium", "--m"], ["low", "--l"]];
export default async function Dashboard() {
  const { sb } = await currentOrg();
  const [{ data: fs }, { data: imps }, { count: asm }] = await Promise.all([
    sb.from("findings").select("severity,status,cvss"), sb.from("scan_imports").select("status"), sb.from("assessments").select("*", { count: "exact", head: true })]);
  const all = fs ?? [], open = all.filter(f => ["validated", "remediating"].includes(f.status)), cand = all.filter(f => f.status === "candidate").length;
  const tracked = all.filter(f => ["validated", "remediating", "remediated"].includes(f.status)), done = tracked.filter(f => f.status === "remediated").length;
  const pct = tracked.length ? Math.round(done / tracked.length * 100) : 0, risk = open.length ? Math.round(open.reduce((a, f) => a + Number(f.cvss ?? 0), 0) / open.length * 10) : 0;
  const counts = SEV.map(([s]) => open.filter(f => f.severity === s).length), total = Math.max(1, counts.reduce((a, b) => a + b, 0));
  const q = (s: string) => (imps ?? []).filter(i => i.status === s).length; let off = 0;
  return <div className="view"><div className="hero"><h1>From raw scans to defensible findings.</h1><p>Import scan output, validate candidate vulnerabilities, track remediation and deliver the report.</p><div style={{ display: "flex", gap: 12, justifyContent: "center" }}><Link className="btn" href="/assessments">Import a scan</Link><Link className="btn" href="/findings">Review findings</Link></div></div>
    <div className="og"><div className="col2"><div className="card"><h2>Open findings</h2><h1><CountUp to={open.length} /></h1><p>{cand} candidates awaiting review · {asm ?? 0} assessments</p></div>
      <div className="card"><h2>Import queue</h2><p>Queued {q("queued")} · Processing {q("processing")} · Failed {q("failed")}</p><div className="pg"><i style={{ width: `${(imps?.length ? q("completed") / imps.length : 0) * 100}%` }} /></div><p>{q("completed")} of {imps?.length ?? 0} completed</p></div></div>
      <div className="orbw"><Orb /><div className="lbl"><b><CountUp to={risk} /></b><p>risk index</p></div></div>
      <div className="col2"><div className="card"><h2>Open by severity</h2><svg className="donut" viewBox="0 0 100 100" role="img" aria-label="Open findings by severity">{SEV.map(([, v], i) => { const l = counts[i] / total * 239, el = counts[i] ? <circle key={v} cx="50" cy="50" r="38" stroke={`var(${v})`} strokeDasharray={`${Math.max(l - 3, 0)} 239`} strokeDashoffset={-off} /> : null; off += l; return el; })}</svg><p style={{ textAlign: "center", marginTop: 6 }}>{SEV.map(([s], i) => `${s} ${counts[i]}`).join(" · ")}</p></div>
      <div className="card"><h2>Remediation</h2><h1><CountUp to={pct} />%</h1><div className="pg"><i style={{ width: `${pct}%` }} /></div></div></div></div></div>;
}
