"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { finalizeEvidence, prepareEvidence } from "@/app/(app)/findings/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
export default function EvidenceUploader({ findingId }: { findingId: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return; setBusy(true); setErr("");
    try {
      const p = await prepareEvidence(findingId, f.name, f.size); if ("error" in p) throw new Error(p.error);
      const { error } = await supabaseBrowser().storage.from("evidence").uploadToSignedUrl(p.path, p.token, f, { contentType: f.type || "application/octet-stream" }); if (error) throw new Error("The upload failed. Please try again.");
      const r = await finalizeEvidence(findingId, p.path, f.name, f.type); if (r.error) throw new Error(r.error); router.refresh();
    } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); } finally { setBusy(false); e.target.value = ""; }
  };
  return <div style={{ display: "grid", gap: 8, marginTop: 10 }}><input type="file" accept=".png,.jpg,.jpeg,.txt,.log,.pdf" disabled={busy} onChange={onPick} aria-label="Attach evidence file" />{busy && <p>Uploading…</p>}{err && <p role="alert" style={{ color: "var(--c)" }}>{err}</p>}</div>;
}
