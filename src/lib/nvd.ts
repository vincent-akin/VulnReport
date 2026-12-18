export type Cve = { id: string; description: string; cvss: number | null; kev: boolean };
export function parseNvd(json: any): Cve[] {
  return (json?.vulnerabilities ?? []).map((v: any) => {
    const c = v.cve, m = c.metrics ?? {};
    const score = (m.cvssMetricV31 ?? m.cvssMetricV30 ?? m.cvssMetricV2 ?? [])[0]?.cvssData?.baseScore;
    return { id: String(c.id), description: String((c.descriptions ?? []).find((d: any) => d.lang === "en")?.value ?? "").slice(0, 1500), cvss: typeof score === "number" ? score : null, kev: !!c.cisaExploitAdd };
  });
}
export async function searchNvd(q: { keyword?: string; cpe?: string }): Promise<Cve[]> {
  const base = "https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=20";
  const url = q.cpe ? `${base}&isVulnerable&cpeName=${encodeURIComponent(q.cpe)}` : `${base}&keywordSearch=${encodeURIComponent(q.keyword ?? "")}`;
  const res = await fetch(url, { headers: process.env.NVD_API_KEY ? { apiKey: process.env.NVD_API_KEY } : {}, signal: AbortSignal.timeout(15000), cache: "no-store" });
  if (!res.ok) throw new Error(`NVD request failed (${res.status})`);
  return parseNvd(await res.json());
}
