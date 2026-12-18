import { describe, expect, it } from "vitest";
import { createHmac } from "crypto";
import { cpe22to23 } from "@/lib/cpe";
import { computeAnalytics } from "@/lib/analytics";
import { flutterwaveHashValid, stripeSignatureValid } from "@/lib/billing/providers";
import { parseNmap } from "@/lib/nmap";
import { render } from "@/lib/reports/render";
import { buildDoc, type Snap } from "@/lib/reports/model";
describe("cpe", () => {
  it("converts Nmap CPE 2.2 to 2.3", () => { expect(cpe22to23("cpe:/a:vsftpd:vsftpd:2.3.4")).toBe("cpe:2.3:a:vsftpd:vsftpd:2.3.4:*:*:*:*:*:*:*"); expect(cpe22to23("cpe:/a:openbsd:openssh:4.7p1")).toContain("openssh:4.7p1"); });
  it("rejects versionless, malformed and unsafe values", () => { expect(cpe22to23("cpe:/a:vsftpd:vsftpd")).toBeNull(); expect(cpe22to23("nope")).toBeNull(); expect(cpe22to23("cpe:/a:x:y:1;drop")).toBeNull(); });
  it("is read from nmap services", () => { const r = parseNmap('<nmaprun><host><address addr="10.0.0.1" addrtype="ipv4"/><ports><port protocol="tcp" portid="21"><state state="open"/><service name="ftp" product="vsftpd" version="2.3.4"><cpe>cpe:/a:vsftpd:vsftpd:2.3.4</cpe></service></port></ports></host></nmaprun>'); expect(r.hosts[0].services[0].cpe).toEqual(["cpe:/a:vsftpd:vsftpd:2.3.4"]); });
});
describe("analytics", () => {
  const now = new Date("2026-12-10T00:00:00Z"), d = (n: number) => new Date(now.getTime() - n * 864e5).toISOString();
  const f = [{ id: "a", severity: "high", status: "remediated", created_at: d(20), host: "h1" }, { id: "b", severity: "critical", status: "validated", created_at: d(3), host: "h1" }, { id: "c", severity: "low", status: "remediating", created_at: d(100), host: "h2" }];
  const ev = [{ finding_id: "a", to_status: "validated", created_at: d(18) }, { finding_id: "a", to_status: "remediated", created_at: d(14) }];
  it("computes MTTR, age buckets and top hosts", () => { const r = computeAnalytics(f, ev, now); expect(r.mttrDays).toBe(4); expect(r.ageBuckets.find(b => b.label === "0-7 days")!.count).toBe(1); expect(r.ageBuckets.find(b => b.label === "90+ days")!.count).toBe(1); expect(r.topHosts[0]).toEqual(["h1", 1]); expect(r.weeks).toHaveLength(12); });
});
describe("provider webhook checks", () => {
  it("accepts a valid Stripe signature and rejects stale or forged ones", () => { const raw = '{"id":"evt_1"}', t = 1_800_000_000, sig = createHmac("sha256", "whsec").update(`${t}.${raw}`).digest("hex"); const now = t * 1000;
    expect(stripeSignatureValid(raw, `t=${t},v1=${sig}`, "whsec", now)).toBe(true); expect(stripeSignatureValid(raw, `t=${t},v1=${sig}`, "whsec", now + 3_600_000)).toBe(false); expect(stripeSignatureValid(raw + "x", `t=${t},v1=${sig}`, "whsec", now)).toBe(false); expect(stripeSignatureValid(raw, null, "whsec", now)).toBe(false); });
  it("checks the Flutterwave hash header", () => { expect(flutterwaveHashValid("abc", "abc")).toBe(true); expect(flutterwaveHashValid("abd", "abc")).toBe(false); expect(flutterwaveHashValid(null, "abc")).toBe(false); });
});
describe("branding", () => {
  const snap: Snap = { brand: { name: "Gamma Sec", color: "#1951fc", footer: "Confidential" }, org: "Acme", assessment: "Lab", generatedAt: "2026-12-10T00:00:00Z", template: "executive", findings: [] };
  it("appears in HTML and passes through the model", async () => { expect(buildDoc(snap).brand?.name).toBe("Gamma Sec"); const html = Buffer.from(await render("html", snap)).toString(); expect(html).toContain("Gamma Sec"); expect(html).toContain("Confidential"); expect(html).toContain("#1951fc"); });
  it("still renders every format with branding", async () => { for (const k of ["pdf", "docx", "xlsx", "pptx", "csv"] as const) expect((await render(k, snap)).length).toBeGreaterThan(50); });
  it("ignores an unsafe colour", async () => { const html = Buffer.from(await render("html", { ...snap, brand: { color: "red;}</style><script>" } })).toString(); expect(html).not.toContain("<script>"); });
});
