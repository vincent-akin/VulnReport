"use server";
import { createHash, randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { entitlement, quotaError } from "@/lib/entitlements";
export async function createAssessment(f: FormData) {
  const { sb, orgId, role } = await currentOrg();
  if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const v = z.object({ name: z.string().min(2).max(120), scope: z.string().max(2000).optional() }).parse({ name: f.get("name"), scope: f.get("scope") || undefined });
  const { data, error } = await sb.from("assessments").insert({ organization_id: orgId, name: v.name, scope_description: v.scope }).select("id").single();
  if (error) throw quotaError(error) ?? new Error("Could not create assessment");
  await sb.rpc("write_audit", { p_org: orgId, p_action: "assessment.created", p_type: "assessment", p_id: data.id });
  redirect(`/assessments/${data.id}`);
}
export async function uploadScan(id: string, f: FormData) {
  const { sb, orgId, role } = await currentOrg();
  if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const file = f.get("file") as File | null;
  if (!file || !file.name.toLowerCase().endsWith(".xml") || file.size === 0 || file.size > 25 * 1024 * 1024) throw new Error("Choose a non-empty .xml file up to 25 MB");
  const sz = await entitlement(sb, orgId, "import_size_mb"); if (sz.limit != null && file.size > sz.limit * 1024 * 1024) throw new Error(`Your plan allows files up to ${sz.limit} MB. Upgrade under Billing.`);
  const usageKey = randomUUID(); const { error: qe } = await sb.rpc("reserve_usage", { p_org: orgId, p_kind: "import", p_key: usageKey }); if (qe) throw quotaError(qe) ?? new Error("Could not start the import");
  const buf = Buffer.from(await file.arrayBuffer()), checksum = createHash("sha256").update(buf).digest("hex");
  const { data: dup } = await sb.from("scan_imports").select("id").eq("assessment_id", id).eq("checksum", checksum).limit(1);
  const path = `${orgId}/${id}/${randomUUID()}.xml`;
  const up = await sb.storage.from("scan-imports").upload(path, buf, { contentType: "application/xml" });
  if (up.error) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); throw new Error("Upload failed"); }
  const { data, error } = await sb.from("scan_imports").insert({ organization_id: orgId, assessment_id: id, source_type: "nmap_xml", original_filename: file.name.slice(0, 200), storage_path: path, file_size_bytes: file.size, checksum, warnings: dup?.length ? ["Identical file already imported for this assessment"] : [] }).select("id").single();
  if (error) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); throw new Error("Could not record import"); }
  await sb.from("jobs").insert({ organization_id: orgId, type: "import.process", payload: { import_id: data.id } });
  await sb.rpc("write_audit", { p_org: orgId, p_action: "import.uploaded", p_type: "scan_import", p_id: data.id });
  revalidatePath(`/assessments/${id}`);
}
export async function processImport(importId: string) {
  const { sb, orgId, role } = await currentOrg();
  if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const { data: imp } = await sb.from("scan_imports").select("id,assessment_id,status").eq("id", importId).single();
  if (!imp || imp.status === "processing" || imp.status === "completed") return;
  await sb.from("scan_imports").update({ status: "queued" }).eq("id", importId);
  const { data: active } = await sb.from("jobs").select("id").eq("payload->>import_id", importId).in("status", ["queued", "running"]).limit(1);
  if (!active?.length) await sb.from("jobs").insert({ organization_id: orgId, type: "import.process", payload: { import_id: importId } });
  revalidatePath(`/assessments/${imp.assessment_id}`);
}
