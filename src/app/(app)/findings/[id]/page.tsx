import { notFound } from "next/navigation";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { NEXT, NEEDS_NOTE, type Status } from "@/lib/findings";
import { changeStatus, addEvidence, recordRetest } from "../actions";
export default async function Finding({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const { sb, role } = await currentOrg(); const can = allowed("writeAssessments", role);
  const { data: f } = await sb.from("findings").select("*, assets(ip,hostname), services(port,protocol,product,version)").eq("id", id).maybeSingle(); if (!f) notFound();
  const { data: ev } = await sb.from("finding_events").select("id,from_status,to_status,note,created_at").eq("finding_id", id).order("created_at", { ascending: false });
  const { data: files } = await sb.from("finding_evidence").select("id,filename,storage_path").eq("finding_id", id);
  const { data: rts } = await sb.from("retests").select("id,result,note,created_at").eq("finding_id", id).order("created_at", { ascending: false });
  const links = await Promise.all((files ?? []).map(async x => ({ ...x, url: (await sb.storage.from("evidence").createSignedUrl(x.storage_path, 300)).data?.signedUrl })));
  const svc = f.services as { port: number; protocol: string } | null, a = f.assets as { ip: string };
  return <div className="view"><h1>{f.title}</h1><p style={{ marginBottom: 16 }}>{a.ip}{svc && `:${svc.port}/${svc.protocol}`} · CVSS {f.cvss ?? "n/a"} · {f.severity} · {f.status}{f.kev && " · in CISA KEV"} · {f.source === "nvd_cpe" ? "exact software match" : "keyword match, verify manually"}</p>
    <div className="grid"><div className="card"><h2>Description</h2><p>{f.description || "No description."}</p></div>
    {can && <form action={changeStatus.bind(null, id)} className="card" style={{ display: "grid", gap: 10 }}><h2>Change status</h2><select name="to">{NEXT[f.status as Status].map(s => <option key={s} value={s}>{s}{NEEDS_NOTE.includes(s) ? " (note required)" : ""}</option>)}</select><textarea name="note" placeholder="Note or justification" /><button className="btn" style={{ justifySelf: "start" }}>Update</button></form>}
    <div className="card"><h2>Evidence</h2>{links.map(l => <p key={l.id}>{l.url ? <a href={l.url}>{l.filename}</a> : l.filename}</p>)}{!links.length && <p>None attached.</p>}{can && <form action={addEvidence.bind(null, id)} style={{ display: "grid", gap: 8, marginTop: 10 }}><input type="file" name="file" accept=".png,.jpg,.jpeg,.txt,.log,.pdf" required /><button className="btn" style={{ justifySelf: "start" }}>Attach</button></form>}</div>
    {(f.status === "remediated" || !!rts?.length) && <div className="card"><h2>Retests</h2>{can && f.status === "remediated" && <form action={recordRetest.bind(null, id)} style={{ display: "grid", gap: 8, marginBottom: 10 }}><select name="result"><option value="passed">Passed (fix confirmed)</option><option value="failed">Failed (still vulnerable)</option></select><textarea name="note" placeholder="Evidence or notes" /><button className="btn" style={{ justifySelf: "start" }}>Record retest</button></form>}{rts?.map(r => <p key={r.id}>{new Date(r.created_at).toLocaleString()}: {r.result}{r.note && ` (${r.note})`}</p>)}</div>}
    <div className="card"><h2>History</h2>{ev?.map(e => <p key={e.id}>{new Date(e.created_at).toLocaleString()}: {e.from_status} → {e.to_status}{e.note && ` (${e.note})`}</p>)}{!ev?.length && <p>No changes yet.</p>}</div></div></div>;
}
