"use client";
import { useEffect, useRef } from "react";
export type Blip = { label: string; sev: string };
export default function Radar({ blips }: { blips: Blip[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!, S = 640, C = S / 2, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const B = blips.slice(0, 10).map((b, i) => ({ ...b, a: i * .9 + .4, r: 90 + (i * 47) % 200, u: -9 })); let t = 0, raf = 0;
    const f = () => {
      const cs = getComputedStyle(document.documentElement), tx = cs.getPropertyValue("--tx"); if (!reduce) t += .025;
      x.clearRect(0, 0, S, S); x.strokeStyle = "rgba(108,192,255,.3)"; x.lineWidth = 1; [1, 2, 3, 4].forEach(i => { x.beginPath(); x.arc(C, C, i * 75, 0, 6.28); x.stroke(); });
      x.beginPath(); x.moveTo(C, 15); x.lineTo(C, S - 15); x.moveTo(15, C); x.lineTo(S - 15, C); x.stroke();
      for (let i = 0; i < 50; i++) { x.beginPath(); x.moveTo(C, C); x.arc(C, C, 300, t - i * .03, t - i * .03 + .04); x.fillStyle = `rgba(55,129,252,${.28 * (1 - i / 50)})`; x.fill(); }
      B.forEach(b => { const d = ((t - b.a) % 6.28 + 6.28) % 6.28; if (reduce || d < .06) b.u = t; const al = reduce ? 1 : Math.max(0, 1 - (t - b.u) / 4);
        if (al > 0) { const px = C + Math.cos(b.a) * b.r, py = C + Math.sin(b.a) * b.r; x.globalAlpha = al; x.fillStyle = cs.getPropertyValue(`--${b.sev === "critical" ? "c" : b.sev === "high" ? "h" : b.sev === "medium" ? "m" : "l"}`); x.beginPath(); x.arc(px, py, 6 + (1 - al) * 14, 0, 6.28); x.fill(); x.font = "16px monospace"; x.fillStyle = tx; x.fillText(b.label, px + 14, py + 5); x.globalAlpha = 1; } });
      raf = requestAnimationFrame(f);
    }; f(); return () => cancelAnimationFrame(raf);
  }, [blips]);
  return <canvas ref={ref} width={640} height={640} role="img" aria-label="Radar of open findings" style={{ width: "100%", maxWidth: 520, margin: "auto", display: "block" }} />;
}
