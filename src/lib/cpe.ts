const SAFE = /^[A-Za-z0-9._~%+\-]*$/;
// Convert an Nmap CPE 2.2 URI (cpe:/a:vsftpd:vsftpd:2.3.4) to the CPE 2.3 string NVD expects. Returns null unless a version is present.
export function cpe22to23(uri: string): string | null {
  if (typeof uri !== "string" || uri.length > 200 || !uri.startsWith("cpe:/")) return null;
  const parts = uri.slice(5).split(":");
  if (parts.length < 4 || !["a", "o", "h"].includes(parts[0]) || !parts[1] || !parts[2] || !parts[3]) return null;
  const out: string[] = [];
  for (const p of parts.slice(0, 7)) {
    if (!SAFE.test(p)) return null;
    let v: string; try { v = decodeURIComponent(p); } catch { return null; }
    out.push(v === "" ? "*" : v.replace(/[\\:*?]/g, m => "\\" + m));
  }
  while (out.length < 11) out.push("*");
  return "cpe:2.3:" + out.join(":");
}
