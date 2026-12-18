export type AF = { id: string; severity: string; status: string; created_at: string; host: string };
export type AE = { finding_id: string; to_status: string; created_at: string };
const DAY = 864e5;
export function computeAnalytics(f: AF[], ev: AE[], now = new Date()) {
  const weeks = Array.from({ length: 12 }, (_, i) => ({ start: new Date(now.getTime() - (11 - i) * 7 * DAY), counts: { critical: 0, high: 0, medium: 0, low: 0, info: 0 } as Record<string, number> }));
  f.forEach(x => { const t = new Date(x.created_at).getTime(); for (let i = 11; i >= 0; i--) if (t >= weeks[i].start.getTime()) { if (t <= now.getTime()) weeks[i].counts[x.severity] = (weeks[i].counts[x.severity] ?? 0) + 1; break; } });
  const first = (id: string, st: string) => { const t = ev.filter(e => e.finding_id === id && e.to_status === st).map(e => new Date(e.created_at).getTime()); return t.length ? Math.min(...t) : null; };
  const durs = f.flatMap(x => { const a = first(x.id, "validated"), b = first(x.id, "remediated"); return a && b && b >= a ? [(b - a) / DAY] : []; });
  const open = f.filter(x => ["validated", "remediating"].includes(x.status)); const age = (x: AF) => (now.getTime() - new Date(x.created_at).getTime()) / DAY;
  const buckets = [["0-7 days", 0, 7], ["8-30 days", 7, 30], ["31-90 days", 30, 90], ["90+ days", 90, Infinity]] as const;
  const hosts = new Map<string, number>(); open.forEach(x => hosts.set(x.host, (hosts.get(x.host) ?? 0) + 1));
  return { weeks, mttrDays: durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length * 10) / 10 : null, remediatedCount: durs.length, ageBuckets: buckets.map(([l, lo, hi]) => ({ label: l, count: open.filter(x => age(x) > lo - (lo === 0 ? 1 : 0) && age(x) <= hi).length })), topHosts: [...hosts].sort((a, b) => b[1] - a[1]).slice(0, 5) };
}
