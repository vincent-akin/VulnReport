import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { FORMATS } from "@/lib/reports/render";
import { TEMPLATES } from "@/lib/reports/model";
import { generateReport } from "./actions";
export default async function Reports() {
  const { sb, role } = await currentOrg();
  const { data: asm } = await sb.from("assessments").select("id,name").order("created_at", { ascending: false });
  const { data: reps } = await sb.from("reports").select("id,template,format,storage_path,created_at,snapshot,assessments(name)").order("created_at", { ascending: false }).limit(50);
  const list = await Promise.all((reps ?? []).map(async r => ({ ...r, url: (await sb.storage.from("reports").createSignedUrl(r.storage_path, 300)).data?.signedUrl })));
  return <div className="view"><h1>Reports</h1><p style={{ marginBottom: 16 }}>Each report is built from a frozen snapshot of validated and in-progress findings.</p>
    {allowed("writeAssessments", role) && <form action={generateReport} className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
      <select name="assessment" required>{asm?.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <select name="template">{Object.entries(TEMPLATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select name="format">{Object.keys(FORMATS).map(k => <option key={k} value={k}>{k.toUpperCase()}</option>)}</select>
      <button className="btn" style={{ justifySelf: "start" }}>Generate report</button></form>}
    <div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Assessment</th><th>Template</th><th>Format</th><th>Created</th><th /></tr></thead><tbody>{list.map(r => <tr key={r.id}><td>{(r.assessments as unknown as { name: string })?.name}</td><td>{TEMPLATES[r.template as keyof typeof TEMPLATES]}</td><td>{r.format.toUpperCase()}</td><td>{new Date(r.created_at).toLocaleString()}</td><td>{r.url && <a className="btn" href={r.url}>Download</a>}</td></tr>)}{!list.length && <tr><td colSpan={5}>No reports yet.</td></tr>}</tbody></table></div></div>;
}
