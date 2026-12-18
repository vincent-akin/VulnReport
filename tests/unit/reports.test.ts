import { describe, expect, it } from "vitest";
import { FORMATS, render, toCsv, type Format } from "@/lib/reports/render";
import type { Snap } from "@/lib/reports/model";
const f = (i: number, title: string) => ({ id: "id" + i, title, cve: "CVE-2011-2523", cvss: 9.8, severity: "critical", status: "validated", host: "10.0.0.5", port: ":21/tcp", description: "<b>x</b>", kev: true });
const snap = (t: Snap["template"]): Snap => ({ org: "Acme", assessment: "Lab", generatedAt: "2026-12-10T00:00:00Z", template: t, findings: [f(1, "vsftpd backdoor"), f(2, "=HYPERLINK(\"x\") password")] });
const magic: Record<Format, string> = { pdf: "%PDF", docx: "PK", xlsx: "PK", pptx: "PK", csv: '"ID"', html: "<!doc" };
describe("reports", () => {
  for (const t of ["executive", "technical", "iso27001"] as const) for (const k of Object.keys(FORMATS) as Format[])
    it(`renders ${t} as ${k}`, async () => { const out = await render(k, snap(t)); expect(out.length).toBeGreaterThan(100); expect(Buffer.from(out).toString("latin1").startsWith(magic[k])).toBe(true); });
  it("neutralises spreadsheet formulas in CSV", () => { expect(toCsv(snap("technical"))).toContain(`"'=HYPERLINK`); });
});
