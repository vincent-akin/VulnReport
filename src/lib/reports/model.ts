export type SF = { id: string; title: string; cve: string | null; cvss: number | null; severity: string; status: string; host: string; port: string; description: string | null; kev: boolean };
export type Template = "executive" | "technical" | "iso27001";
export type Brand = { name?: string | null; color?: string | null; footer?: string | null };
export type Snap = { brand?: Brand; org: string; assessment: string; generatedAt: string; template: Template; findings: SF[] };
export type Doc = { brand?: Brand; title: string; subtitle: string; sections: { heading: string; paras: string[]; table?: { head: string[]; rows: string[][] } }[] };
export const SEV = ["critical", "high", "medium", "low", "info"];
export const TEMPLATES: Record<Template, string> = { executive: "Executive summary", technical: "Technical report", iso27001: "ISO 27001 mapping" };
export function isoControl(f: SF) {
  const t = `${f.title} ${f.description ?? ""}`.toLowerCase();
  if (/password|credential|default login/.test(t)) return "A.5.17 Authentication information";
  if (/telnet|cleartext|plaintext|ssl|tls/.test(t)) return "A.8.24 Use of cryptography";
  return "A.8.8 Management of technical vulnerabilities";
}
const row = (f: SF) => [f.id.slice(0, 8), f.title, f.cve ?? "-", `${f.host}${f.port}`, f.cvss == null ? "-" : String(f.cvss), f.severity, f.status];
const HEAD = ["ID", "Finding", "CVE", "Host", "CVSS", "Severity", "Status"];
export function buildDoc(s: Snap): Doc {
  const by = SEV.map(v => [v, String(s.findings.filter(f => f.severity === v).length)]);
  const kev = s.findings.filter(f => f.kev).length;
  const sections: Doc["sections"] = [{ heading: "Summary", paras: [`Assessment: ${s.assessment}. Organization: ${s.org}.`, `${s.findings.length} validated or in-progress findings are included. Unreviewed candidates and false positives are excluded.`, kev ? `${kev} finding(s) are listed in the CISA Known Exploited Vulnerabilities catalog.` : "None are listed in the CISA Known Exploited Vulnerabilities catalog."] },
    { heading: "Findings by severity", paras: [], table: { head: ["Severity", "Count"], rows: by } }];
  if (s.template === "executive") sections.push({ heading: "Top risks", paras: [], table: { head: HEAD, rows: s.findings.slice(0, 5).map(row) } });
  if (s.template === "technical") { sections.push({ heading: "All findings", paras: [], table: { head: HEAD, rows: s.findings.map(row) } }); s.findings.forEach(f => sections.push({ heading: f.title, paras: [`Host: ${f.host}${f.port}. CVSS: ${f.cvss ?? "n/a"} (${f.severity}). Status: ${f.status}.`, f.description ?? "No description."] })); }
  if (s.template === "iso27001") { const m = new Map<string, SF[]>(); s.findings.forEach(f => m.set(isoControl(f), [...(m.get(isoControl(f)) ?? []), f]));
    sections.push({ heading: "ISO/IEC 27001:2022 Annex A mapping", paras: ["Indicative mapping for discussion with your auditor, not a compliance determination."], table: { head: ["Control", "Findings", "Highest severity"], rows: [...m].map(([c, l]) => [c, String(l.length), SEV.find(v => l.some(f => f.severity === v)) ?? "info"]) } }); }
  return { brand: s.brand, title: `${TEMPLATES[s.template]}: ${s.assessment}`, subtitle: `Generated ${s.generatedAt.slice(0, 10)}`, sections };
}
