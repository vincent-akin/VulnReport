import Radar from "@/components/Radar";
import { currentOrg } from "@/lib/org";
export default async function RadarPage() {
  const { sb } = await currentOrg();
  const { data } = await sb.from("findings").select("id,title,cve_id,cvss,severity,kev").in("status", ["validated", "remediating"]).order("cvss", { ascending: false, nullsFirst: false }).limit(10);
  const blips = (data ?? []).map(f => ({ label: f.cve_id ?? f.title.slice(0, 18), sev: f.severity }));
  return <div className="view"><h1>Threat radar</h1><p style={{ marginBottom: 16 }}>Validated and in-progress findings, highest CVSS first. Blips light up as the sweep passes.</p>
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))" }}><div className="card"><Radar blips={blips} /></div><div className="card"><h2>Priority list</h2>{data?.map(f => <p key={f.id} style={{ borderLeft: "2px solid var(--b3)", padding: "6px 10px", marginBottom: 8 }}><b style={{ color: "var(--tx)" }}>{f.cve_id ?? "Config issue"}</b> · CVSS {f.cvss ?? "n/a"}{f.kev && " · known exploited"}<br />{f.title}</p>)}{!data?.length && <p>Nothing validated yet. Validate findings to see them here.</p>}</div></div></div>;
}
