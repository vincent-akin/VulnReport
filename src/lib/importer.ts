import type { SupabaseClient } from "@supabase/supabase-js";
import { parseNmap } from "@/lib/nmap";
export async function runImport(sb: SupabaseClient, importId: string) {
  const { data: imp } = await sb.from("scan_imports").select("id,organization_id,assessment_id,storage_path").eq("id", importId).single();
  if (!imp) throw new Error("Import not found");
  await sb.from("scan_imports").update({ status: "processing" }).eq("id", importId);
  try {
    const dl = await sb.storage.from("scan-imports").download(imp.storage_path); if (dl.error) throw new Error("Could not read the uploaded file");
    const r = parseNmap(await dl.data.text());
    for (const h of r.hosts) {
      const { data: a, error } = await sb.from("assets").upsert({ organization_id: imp.organization_id, assessment_id: imp.assessment_id, import_id: importId, ip: h.ip, hostname: h.hostname, os_guess: h.os, state: h.state, last_seen_at: new Date().toISOString() }, { onConflict: "assessment_id,ip" }).select("id").single();
      if (error || !a) throw new Error("Could not save a host");
      if (h.services.length) { const { error: e2 } = await sb.from("services").upsert(h.services.map(s => ({ organization_id: imp.organization_id, asset_id: a.id, port: s.port, protocol: s.protocol, state: s.state, service_name: s.name, product: s.product, version: s.version, extra_info: s.extra, cpe: s.cpe })), { onConflict: "asset_id,port,protocol" }); if (e2) throw new Error("Could not save services"); }
    }
    await sb.from("scan_imports").update({ status: "completed", parser_version: "nmap-1", warnings: r.warnings, completed_at: new Date().toISOString() }).eq("id", importId);
    await sb.from("audit_logs").insert({ organization_id: imp.organization_id, action: "import.processed", entity_type: "scan_import", entity_id: importId, new_values: { hosts: r.hosts.length } });
  } catch (e) {
    await sb.from("scan_imports").update({ status: "failed", warnings: [e instanceof Error ? e.message : "Processing failed"] }).eq("id", importId);
    throw e;
  }
}
