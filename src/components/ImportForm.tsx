"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { abortScanUpload, finalizeScanUpload, prepareScanUpload } from "@/app/(app)/import/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
export default function ImportForm({ assessments, lockTo }: { assessments: { id: string; name: string }[]; lockTo?: string }) {
  const router = useRouter(), input = useRef<HTMLInputElement>(null);
  const [pick, setPick] = useState(lockTo ?? assessments[0]?.id ?? "new"), [name, setName] = useState(""), [file, setFile] = useState<File | null>(null), [over, setOver] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!file) return; setBusy(true); setErr("");
    try {
      const p = await prepareScanUpload({ assessment: pick, name, filename: file.name, size: file.size }); if ("error" in p) throw new Error(p.error);
      const { error } = await supabaseBrowser().storage.from("scan-imports").uploadToSignedUrl(p.path, p.token, file, { contentType: "application/xml" });
      if (error) { await abortScanUpload(p.usageKey); throw new Error("The upload failed. Please try again."); }
      const f = await finalizeScanUpload({ assessmentId: p.assessmentId, path: p.path, usageKey: p.usageKey, filename: file.name }); if (f.error) throw new Error(f.error);
      router.push(`/assessments/${p.assessmentId}`); router.refresh();
    } catch (x) { setErr(x instanceof Error ? x.message : "Import failed."); setBusy(false); }
  };
  return <form onSubmit={submit} style={{ display: "grid", gap: 14, maxWidth: 640 }}>
    {!lockTo && <label style={{ display: "grid", gap: 6 }}>Assessment<select value={pick} onChange={e => setPick(e.target.value)}>{assessments.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}<option value="new">Create a new assessment…</option></select></label>}
    {pick === "new" && <input value={name} onChange={e => setName(e.target.value)} placeholder="New assessment name" required />}
    <div className={`drop ${over ? "ov" : ""}`} role="button" tabIndex={0} onClick={() => input.current?.click()} onKeyDown={e => (e.key === "Enter" || e.key === " ") && input.current?.click()}
      onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); setFile(e.dataTransfer.files[0] ?? null); }}>
      <svg className="ic" viewBox="0 0 24 24" style={{ width: 44, height: 44 }}><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>
      <h2 style={{ margin: "10px 0 4px" }}>{file ? file.name : "Drop an Nmap XML file here, or click to choose"}</h2>
      <p>{file ? `${Math.max(1, Math.round(file.size / 1024))} KB selected` : ".xml, up to your plan's file size limit"}</p>
      <input ref={input} type="file" accept=".xml" hidden onChange={e => setFile(e.target.files?.[0] ?? null)} />
    </div>
    {err && <p role="alert" style={{ color: "var(--c)" }}>{err}</p>}
    <button className="btn" disabled={busy || !file} style={{ justifySelf: "start", opacity: busy || !file ? .6 : 1 }}>{busy ? "Uploading…" : "Upload and process"}</button>
  </form>;
}
