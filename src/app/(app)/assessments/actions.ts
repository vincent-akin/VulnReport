"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { quotaError } from "@/lib/entitlements";
export async function createAssessment(f: FormData) {
  const { sb, orgId, role } = await currentOrg();
  if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const v = z.object({ name: z.string().min(2).max(120), scope: z.string().max(2000).optional() }).parse({ name: f.get("name"), scope: f.get("scope") || undefined });
  const { data, error } = await sb.from("assessments").insert({ organization_id: orgId, name: v.name, scope_description: v.scope }).select("id").single();
  if (error) throw quotaError(error) ?? new Error("Could not create assessment");
  await sb.rpc("write_audit", { p_org: orgId, p_action: "assessment.created", p_type: "assessment", p_id: data.id });
  redirect(`/assessments/${data.id}`);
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
