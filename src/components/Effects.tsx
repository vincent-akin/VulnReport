"use client";
import { useEffect, useRef } from "react";
export default function Effects() {
  const glow = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, x = c.getContext("2d")!, m = { x: -999, y: -999 };
    const rs = () => { c.width = innerWidth; c.height = innerHeight; }; rs(); addEventListener("resize", rs);
    const N = Array.from({ length: 60 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: Math.random() - .5, vy: Math.random() - .5 }));
    let raf = 0; const loop = () => {
      const dark = document.documentElement.dataset.theme !== "light", col = dark ? "108,192,255" : "25,81,252";
      x.clearRect(0, 0, c.width, c.height);
      N.forEach((a, i) => { a.x += a.vx * .4; a.y += a.vy * .4; if (a.x < 0 || a.x > c.width) a.vx *= -1; if (a.y < 0 || a.y > c.height) a.vy *= -1;
        const dm = Math.hypot(a.x - m.x, a.y - m.y); if (dm < 150) { a.x += (m.x - a.x) * .01; a.y += (m.y - a.y) * .01; x.strokeStyle = `rgba(${col},${1 - dm / 150})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(m.x, m.y); x.stroke(); }
        x.fillStyle = `rgba(${col},.7)`; x.fillRect(a.x, a.y, 2, 2);
        for (let j = i + 1; j < N.length; j++) { const b = N[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 120) { x.strokeStyle = `rgba(${col},${.22 * (1 - d / 120)})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } } });
      raf = requestAnimationFrame(loop); }; loop();
    const move = (e: PointerEvent) => { m.x = e.clientX; m.y = e.clientY; glow.current!.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      const card = (e.target as HTMLElement).closest?.(".card") as HTMLElement | null; if (card) { const r = card.getBoundingClientRect(); card.style.setProperty("--mx", e.clientX - r.left + "px"); card.style.setProperty("--my", e.clientY - r.top + "px"); } };
    const down = (e: PointerEvent) => { const add = (cls: string, st: Record<string, string>) => { const d = document.createElement("i"); d.className = cls; d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px"; Object.entries(st).forEach(([k, v]) => d.style.setProperty(k, v)); document.body.appendChild(d); setTimeout(() => d.remove(), 700); };
      add("rip", {}); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add("dot", { "--dx": Math.cos(a) * 40 + "px", "--dy": Math.sin(a) * 40 + "px" }); } };
    addEventListener("pointermove", move); addEventListener("pointerdown", down);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", rs); removeEventListener("pointermove", move); removeEventListener("pointerdown", down); };
  }, []);
  return <><canvas id="bgnet" ref={cv} aria-hidden /><div id="glow" ref={glow} aria-hidden /></>;
}
