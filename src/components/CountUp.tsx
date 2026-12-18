"use client";
import { useEffect, useState } from "react";
export default function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => { const t0 = performance.now(); let raf = 0; const f = (t: number) => { const p = Math.min(1, (t - t0) / 1000); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [to]);
  return <>{v}</>;
}
