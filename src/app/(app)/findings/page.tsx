import Link from "next/link";
import { currentOrg } from "@/lib/org";
const SEV = ["critical", "high", "medium", "low", "info"];
export default async function Findings({ searchParams }: { searchParams: Promise<{ sev?: string; q?: string }> }) {
  const { sev, q } = await searchParams; const { sb } = await currentOrg();
  let query = sb.from("findings").select("id,title,cve_id,cvss,severity,status,kev,assets(ip)").order("cvss", { ascending: false, nullsFirst: false }).limit(200);
  if (sev && SEV.includes(sev)) query = query.eq("severity", sev);
  if (q) query = query.ilike("title", `%${q.replace(/[%_,]/g, "")}%`);
  const { data } = await query;
  return <div className="view"><h1>Findings</h1><p style={{ marginBottom: 12 }}>CVE matches are candidates until an analyst validates them.</p>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}><Link className="btn" href="/findings">All</Link>{SEV.map(s => <Link key={s} className="btn" href={`/findings?sev=${s}`}>{s}</Link>)}</div>
    <div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Finding</th><th>Host</th><th>CVSS</th><th>Severity</th><th>Status</th></tr></thead><tbody>{data?.map(f => <tr key={f.id}><td><Link href={`/findings/${f.id}`}>{f.title}</Link>{f.kev && " 🔥"}</td><td>{(f.assets as unknown as { ip: string })?.ip}</td><td>{f.cvss ?? "-"}</td><td>{f.severity}</td><td>{f.status}</td></tr>)}{!data?.length && <tr><td colSpan={5}>No findings. Process an import, then match CVEs on the assessment page.</td></tr>}</tbody></table></div></div>;
}
