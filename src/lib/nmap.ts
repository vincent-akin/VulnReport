import { XMLParser } from "fast-xml-parser";
export type Svc = { port: number; protocol: string; state: string; name: string | null; product: string | null; version: string | null; extra: string | null; cpe: string[] };
export type Host = { ip: string; hostname: string | null; os: string | null; state: string; services: Svc[] };
const arr = <T,>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const str = (v: unknown) => (v == null || v === "" ? null : String(v).slice(0, 300));
const IP = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-fA-F:]{2,45})$/;
const MAX_HOSTS = 5000;
export function parseNmap(xml: string) {
  // Block DTDs and entities outright (XXE and entity-expansion attacks).
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("DTD or entity declarations are not allowed");
  const doc = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", processEntities: false }).parse(xml);
  const run = doc?.nmaprun; if (!run) throw new Error("Not an Nmap XML file");
  const warnings: string[] = []; const hosts: Host[] = [];
  for (const h of arr<any>(run.host)) {
    if (hosts.length >= MAX_HOSTS) { warnings.push(`Host limit of ${MAX_HOSTS} reached; remaining hosts skipped`); break; }
    const addr = arr<any>(h.address).find(a => a["@_addrtype"] === "ipv4" || a["@_addrtype"] === "ipv6");
    const ip = str(addr?.["@_addr"]);
    if (!ip || !IP.test(ip)) { warnings.push("Skipped a host with a missing or invalid address"); continue; }
    const services: Svc[] = arr<any>(h.ports?.port).flatMap(p => {
      const port = Number(p["@_portid"]); if (!Number.isInteger(port) || port < 0 || port > 65535) return [];
      const s = p.service ?? {};
      return [{ port, protocol: String(p["@_protocol"] ?? "tcp"), state: String(p.state?.["@_state"] ?? "unknown"), name: str(s["@_name"]), product: str(s["@_product"]), version: str(s["@_version"]), extra: str(s["@_extrainfo"]), cpe: arr<unknown>(s.cpe).map(c => String(c).slice(0, 200)).slice(0, 5) }];
    });
    hosts.push({ ip, hostname: str(arr<any>(h.hostnames?.hostname)[0]?.["@_name"]), os: str(arr<any>(h.os?.osmatch)[0]?.["@_name"]), state: String(h.status?.["@_state"] ?? "up"), services });
  }
  return { hosts, warnings, scanner: str(run["@_scanner"]), version: str(run["@_version"]) };
}
