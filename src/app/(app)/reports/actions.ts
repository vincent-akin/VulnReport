"use server";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { assertFeature, entitlement, quotaError } from "@/lib/entitlements";
import { FORMATS, render, type Format } from "@/lib/reports/render";
import type { Snap } from "@/lib/reports/model";
const REPORTABLE = ["validated", "remediating", "remediated", "accepted_risk"];
export async function generateReport(f: FormData) {
  const { sb, orgId, orgName, role } = await currentOrg(); if (!allowed("writeAssessments", role)) throw new Error("forbidden");
  const v = z.object({ assessment: z.string().uuid(), template: z.enum(["executive", "technical", "iso27001"]), format: z.enum(Object.keys(FORMATS) as [Format, ...Format[]]) }).parse({ assessment: f.get("assessment"), template: f.get("template"), format: f.get("format") });
  await assertFeature(sb, orgId, `report_format_${v.format}`);
  const usageKey = randomUUID(); const { error: qe } = await sb.rpc("reserve_usage", { p_org: orgId, p_kind: "report", p_key: usageKey }); if (qe) throw quotaError(qe) ?? new Error("Could not start the report");
  const bEnt = await entitlement(sb, orgId, "report_branding"); const { data: br } = bEnt.enabled ? await sb.from("org_branding").select("brand_name,accent_color,footer_text").eq("organization_id", orgId).maybeSingle() : { data: null };
  const { data: a } = await sb.from("assessments").select("name").eq("id", v.assessment).single(); if (!a) throw new Error("Assessment not found");
  const { data: rows } = await sb.from("findings").select("id,title,cve_id,cvss,severity,status,kev,description,assets(ip),services(port,protocol)").eq("assessment_id", v.assessment).in("status", REPORTABLE).order("cvss", { ascending: false, nullsFirst: false });
  const snap: Snap = { brand: br ? { name: br.brand_name, color: br.accent_color, footer: br.footer_text } : undefined, org: orgName, assessment: a.name, generatedAt: new Date().toISOString(), template: v.template, findings: (rows ?? []).map(r => { const s = r.services as unknown as { port: number; protocol: string } | null; return { id: r.id, title: r.title, cve: r.cve_id, cvss: r.cvss == null ? null : Number(r.cvss), severity: r.severity, status: r.status, host: (r.assets as unknown as { ip: string }).ip, port: s ? `:${s.port}/${s.protocol}` : "", description: r.description, kev: r.kev }; }) };
  const bytes = await render(v.format, snap), path = `${orgId}/${randomUUID()}.${v.format}`;
  const up = await sb.storage.from("reports").upload(path, bytes, { contentType: FORMATS[v.format] }); if (up.error) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); throw new Error("Could not store the report"); }
  const { data: rep, error } = await sb.from("reports").insert({ organization_id: orgId, assessment_id: v.assessment, template: v.template, format: v.format, storage_path: path, snapshot: snap }).select("id").single(); if (error) { await sb.rpc("release_usage", { p_org: orgId, p_key: usageKey }); throw new Error("Could not record the report"); }
  await sb.rpc("write_audit", { p_org: orgId, p_action: "report.generated", p_type: "report", p_id: rep.id, p_new: { format: v.format, template: v.template } });
  revalidatePath("/reports");
}
