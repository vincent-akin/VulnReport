import Link from "next/link";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { createAssessment } from "./actions";
export default async function Assessments() {
  const { sb, role } = await currentOrg();
  const { data } = await sb.from("assessments").select("id,name,status,created_at").order("created_at", { ascending: false });
  return <div className="view"><h1>Assessments</h1><p style={{ marginBottom: 16 }}>Each assessment groups scan imports, assets and findings.</p>
    {allowed("writeAssessments", role) && <form action={createAssessment} className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}><input name="name" placeholder="Assessment name" required /><textarea name="scope" placeholder="Scope description (optional)" /><button className="btn" style={{ justifySelf: "start" }}>Create assessment</button></form>}
    <div className="grid">{data?.map(a => <Link key={a.id} href={`/assessments/${a.id}`} className="card"><b>{a.name}</b><p>{a.status} · {new Date(a.created_at).toLocaleDateString()}</p></Link>)}{!data?.length && <p>No assessments yet.</p>}</div></div>;
}
