"use server";
import { createHash, randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { entitlement, quotaError } from "@/lib/entitlements";
import { runImport } from "@/lib/importer";
// Files go from the browser straight to Supabase Storage with a one-time signed URL, because hosting platforms cap request bodies at a few MB.
const MB = 1024 * 1024, HARD_MAX = 25 * MB;
export type Prep = { error: string } | { path: string; token: string; assessmentId: string; usageKey: string };
export async function prepareScanUpload(a: { assessment: string; name?: string; filename: string; size: number }): Promise<Prep> {
  let usageKey = "", orgId = "";
  try {
    const ctx = await currentOrg(); const { sb, role } = ctx; orgId = ctx.orgId; if (!allowed("writeAssessments", role)) return { error: "Your role cannot import scans." };
    if (!/\.xml$/i.test(a.filename) || !Number.isInteger(a.size) || a.size <= 0 || a.size > HARD_MAX) return { error: "Choose a non-empty .xml file up to 25 MB." };
    const sz = await entitlement(sb, orgId, "import_size_mb"); if (sz.limit != null && a.size > sz.limit * MB) return { error: `Your plan allows files up to ${sz.limit} MB. Upgrade under Billing.` };
    usageKey = randomUUID(); const { error: qe } = await sb.rpc("reserve_usage", { p_org: orgId, p_kind: "import", p_key: usageKey }); if (qe) return { error: quotaError(qe)?.message ?? "Could not start the import." };
    let id: string;
    if (a.assessment === "new") {
      const n = z.string().trim().min(2).max(120).safeParse(a.name); if (!n.success) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); return { error: "Enter a name for the new assessment (2 to 120 characters)." }; }
      const { data, error } = await sb.from("assessments").insert({ organization_id: orgId, name: n.data }).select("id").single();
      if (error || !data) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); return { error: quotaError(error)?.message ?? "Could not create the assessment." }; }
      await sb.rpc("write_audit", { p_org: orgId, p_action: "assessment.created", p_type: "assessment", p_id: data.id }); id = data.id;
    } else { const u = z.string().uuid().safeParse(a.assessment); if (!u.success) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); return { error: "Choose an assessment." }; } id = u.data; }
    const path = `${orgId}/${id}/${randomUUID()}.xml`, { data: up, error: ue } = await sb.storage.from("scan-imports").createSignedUploadUrl(path);
    if (ue || !up) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); return { error: "Could not prepare the upload." }; }
    return { path, token: up.token, assessmentId: id, usageKey };
  } catch (e) { return { error: e instanceof Error ? e.message : "Could not prepare the upload." }; }
}
export async function abortScanUpload(usageKey: string) { const { sb, orgId } = await currentOrg(); await sb.rpc("release_usage", { p_org: orgId, p_key: z.string().uuid().parse(usageKey) }); }
export async function finalizeScanUpload(a: { assessmentId: string; path: string; usageKey: string; filename: string }): Promise<{ error?: string }> {
  try {
    const { sb, orgId, role } = await currentOrg(); if (!allowed("writeAssessments", role)) return { error: "forbidden" };
    const v = z.object({ assessmentId: z.string().uuid(), usageKey: z.string().uuid(), filename: z.string().max(200) }).parse(a);
    if (!new RegExp(`^${orgId}/${v.assessmentId}/[0-9a-f-]{36}\\.xml$`).test(a.path)) return { error: "Invalid upload." }; // the file must be in this organization's folder
    const release = () => sb.rpc("release_usage", { p_org: orgId, p_key: v.usageKey });
    const dl = await sb.storage.from("scan-imports").download(a.path); if (dl.error) { await release(); return { error: "The uploaded file was not found." }; }
    const buf = Buffer.from(await dl.data.arrayBuffer()), sz = await entitlement(sb, orgId, "import_size_mb");
    if (buf.length === 0 || buf.length > HARD_MAX || (sz.limit != null && buf.length > sz.limit * MB)) { await sb.storage.from("scan-imports").remove([a.path]); await release(); return { error: "That file is too large for your plan." }; }
    const checksum = createHash("sha256").update(buf).digest("hex");
    const { data: dup } = await sb.from("scan_imports").select("id").eq("assessment_id", v.assessmentId).eq("checksum", checksum).limit(1);
    const { data, error } = await sb.from("scan_imports").insert({ organization_id: orgId, assessment_id: v.assessmentId, source_type: "nmap_xml", original_filename: v.filename.slice(0, 200), storage_path: a.path, file_size_bytes: buf.length, checksum, warnings: dup?.length ? ["Identical file already imported for this assessment"] : [] }).select("id").single();
    if (error || !data) { await release(); return { error: "Could not record the import." }; }
    if (process.env.PROCESS_INLINE !== "false") { try { await runImport(sb, data.id); } catch { /* marked failed with a reason */ } } // default: parse right away
    else await sb.from("jobs").insert({ organization_id: orgId, type: "import.process", payload: { import_id: data.id } }); // PROCESS_INLINE=false: leave it to the worker
    await sb.rpc("write_audit", { p_org: orgId, p_action: "import.uploaded", p_type: "scan_import", p_id: data.id });
    revalidatePath(`/assessments/${v.assessmentId}`); return {};
  } catch (e) { return { error: e instanceof Error ? e.message : "Import failed." }; }
}
