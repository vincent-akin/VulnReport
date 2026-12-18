"use server";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { canMove, NEEDS_NOTE, severity, STATUSES, type Status } from "@/lib/findings";
import { searchNvd } from "@/lib/nvd";
import { cpe22to23 } from "@/lib/cpe";
const BATCH = 4; // NVD allows about 5 unauthenticated requests per 30 seconds
export async function matchCves(assessmentId: string) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const { data: svcs } = await sb.from("services").select("id,asset_id,product,version,cpe,assets!inner(assessment_id)").eq("assets.assessment_id", assessmentId).eq("state", "open").is("enriched_at", null).limit(60);
  type Q = { q: { cpe?: string; keyword?: string }; label: string; source: string; list: NonNullable<typeof svcs> };
  const groups = new Map<string, Q>(), skip: string[] = [];
  for (const s of svcs ?? []) {
    const cpe = ((s.cpe as string[] | null) ?? []).map(cpe22to23).find(Boolean) ?? undefined;
    const key = cpe ? `cpe:${cpe}` : s.product && s.version ? `kw:${s.product} ${s.version}` : null;
    if (!key) { skip.push(s.id); continue; }
    const g = groups.get(key) ?? { q: cpe ? { cpe } : { keyword: `${s.product} ${s.version}` }, label: cpe ? cpe.split(":").slice(4, 6).join(" ") : `${s.product} ${s.version}`, source: cpe ? "nvd_cpe" : "nvd_keyword", list: [] };
    g.list.push(s); groups.set(key, g);
  }
  if (skip.length) await sb.from("services").update({ enriched_at: new Date().toISOString() }).in("id", skip); // nothing to match on
  let n = 0;
  for (const g of [...groups.values()].slice(0, BATCH)) {
    const cves = await searchNvd(g.q);
    for (const s of g.list) {
      if (cves.length) await sb.from("findings").upsert(cves.map(c => ({ organization_id: orgId, assessment_id: assessmentId, asset_id: s.asset_id, service_id: s.id, cve_id: c.id, title: `${g.label}: ${c.id}`, description: c.description, cvss: c.cvss, severity: severity(c.cvss), kev: c.kev, source: g.source })), { onConflict: "service_id,cve_id", ignoreDuplicates: true });
      await sb.from("services").update({ enriched_at: new Date().toISOString() }).eq("id", s.id); n += cves.length;
    }
  }
  await sb.rpc("write_audit", { p_org: orgId, p_action: "findings.matched", p_type: "assessment", p_id: assessmentId, p_new: { candidates: n } });
  revalidatePath(`/assessments/${assessmentId}`); revalidatePath("/findings");
}
export async function changeStatus(id: string, f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const to = z.enum(STATUSES).parse(f.get("to")), note = String(f.get("note") ?? "").trim().slice(0, 1000);
  const { data: cur } = await sb.from("findings").select("status").eq("id", id).single(); if (!cur) throw new Error("not found");
  const from = cur.status as Status; if (!canMove(from, to)) throw new Error("That status change is not allowed");
  if (NEEDS_NOTE.includes(to) && note.length < 5) throw new Error("A short justification is required");
  await sb.from("findings").update({ status: to, updated_at: new Date().toISOString() }).eq("id", id);
  await sb.from("finding_events").insert({ organization_id: orgId, finding_id: id, from_status: from, to_status: to, note: note || null });
  await sb.rpc("write_audit", { p_org: orgId, p_action: "finding.status_changed", p_type: "finding", p_id: id, p_new: { from, to } });
  revalidatePath(`/findings/${id}`);
}
const OK = new Set(["png", "jpg", "jpeg", "txt", "pdf", "log"]);
export async function addEvidence(id: string, f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const file = f.get("file") as File | null; const ext = file?.name.split(".").pop()?.toLowerCase() ?? "";
  if (!file || !OK.has(ext) || file.size === 0 || file.size > 10 * 1024 * 1024) throw new Error("Use a png, jpg, txt, log or pdf file up to 10 MB");
  const path = `${orgId}/${id}/${randomUUID()}.${ext}`;
  const up = await sb.storage.from("evidence").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type || "application/octet-stream" }); if (up.error) throw new Error("Upload failed");
  await sb.from("finding_evidence").insert({ organization_id: orgId, finding_id: id, storage_path: path, filename: file.name.slice(0, 200), size_bytes: file.size, content_type: file.type });
  await sb.rpc("write_audit", { p_org: orgId, p_action: "evidence.added", p_type: "finding", p_id: id });
  revalidatePath(`/findings/${id}`);
}
export async function recordRetest(id: string, f: FormData) {
  const { sb, orgId, role } = await currentOrg(); if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const result = z.enum(["passed", "failed"]).parse(f.get("result")), note = String(f.get("note") ?? "").trim().slice(0, 1000);
  const { data: cur } = await sb.from("findings").select("status").eq("id", id).single(); if (cur?.status !== "remediated") throw new Error("Only remediated findings can be retested");
  await sb.from("retests").insert({ organization_id: orgId, finding_id: id, result, note: note || null });
  if (result === "failed") { await sb.from("findings").update({ status: "validated", updated_at: new Date().toISOString() }).eq("id", id); await sb.from("finding_events").insert({ organization_id: orgId, finding_id: id, from_status: "remediated", to_status: "validated", note: note || "Retest failed" }); }
  await sb.rpc("write_audit", { p_org: orgId, p_action: "finding.retested", p_type: "finding", p_id: id, p_new: { result } });
  revalidatePath(`/findings/${id}`);
}
