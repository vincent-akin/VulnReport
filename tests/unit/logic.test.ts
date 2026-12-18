import { describe, expect, it } from "vitest";
import { createHmac } from "crypto";
import { parseNmap } from "@/lib/nmap";
import { canMove, NEEDS_NOTE, severity } from "@/lib/findings";
import { parseNvd } from "@/lib/nvd";
import { periodEnd, validSignature } from "@/lib/billing/paystack";
import { allowed } from "@/lib/permissions";
const XML = `<nmaprun scanner="nmap"><host><status state="up"/><address addr="192.168.56.101" addrtype="ipv4"/><hostnames><hostname name="meta"/></hostnames><ports><port protocol="tcp" portid="21"><state state="open"/><service name="ftp" product="vsftpd" version="2.3.4"/></port><port protocol="tcp" portid="99999"><state state="open"/></port></ports></host><host><address addr="not an ip" addrtype="ipv4"/></host></nmaprun>`;
describe("nmap parser", () => {
  it("extracts hosts and services, skipping invalid ones", () => { const r = parseNmap(XML); expect(r.hosts).toHaveLength(1); expect(r.hosts[0].services).toHaveLength(1); expect(r.hosts[0].services[0].product).toBe("vsftpd"); expect(r.warnings.length).toBe(1); });
  it("rejects DTDs and non-nmap files", () => { expect(() => parseNmap('<!DOCTYPE x [<!ENTITY a "b">]><nmaprun/>')).toThrow(); expect(() => parseNmap("<html/>")).toThrow(); });
});
describe("findings", () => {
  it("maps CVSS to severity", () => { expect([9.8, 7, 5.3, 2, 0, null].map(severity)).toEqual(["critical", "high", "medium", "low", "info", "info"]); });
  it("enforces the status workflow", () => { expect(canMove("candidate", "validated")).toBe(true); expect(canMove("candidate", "remediated")).toBe(false); expect(NEEDS_NOTE).toContain("false_positive"); });
});
describe("nvd", () => { it("reads score, description and KEV flag", () => { const r = parseNvd({ vulnerabilities: [{ cve: { id: "CVE-1", descriptions: [{ lang: "en", value: "d" }], metrics: { cvssMetricV31: [{ cvssData: { baseScore: 9.8 } }] }, cisaExploitAdd: "2022-01-01" } }, { cve: { id: "CVE-2", descriptions: [], metrics: {} } }] }); expect(r[0]).toMatchObject({ cvss: 9.8, kev: true }); expect(r[1]).toMatchObject({ cvss: null, kev: false }); }); });
describe("billing", () => {
  it("verifies webhook signatures", () => { const raw = '{"event":"charge.success"}', sig = createHmac("sha512", "k").update(raw).digest("hex"); expect(validSignature(raw, sig, "k")).toBe(true); expect(validSignature(raw + " ", sig, "k")).toBe(false); expect(validSignature(raw, null, "k")).toBe(false); });
  it("clamps period ends to month length", () => { expect(periodEnd(new Date("2026-01-31T00:00:00Z"), "month").toISOString().slice(0, 10)).toBe("2026-02-28"); expect(periodEnd(new Date("2028-02-29T00:00:00Z"), "year").toISOString().slice(0, 10)).toBe("2029-02-28"); });
});
describe("permissions", () => { it("limits writes to owner, admin and analyst", () => { expect(allowed("writeAssessments", "analyst")).toBe(true); expect(allowed("writeAssessments", "reviewer")).toBe(false); expect(allowed("manageMembers", "analyst")).toBe(false); expect(allowed("manageMembers", null)).toBe(false); }); });
