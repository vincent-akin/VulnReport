"use client";
import { useEffect, useRef } from "react";
export default function Orb() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!, S = 680, C = S / 2, m = { x: 0, y: 0 }; let t = 0, raf = 0;
    const mv = (e: PointerEvent) => { m.x = e.clientX / innerWidth * 2 - 1; m.y = e.clientY / innerHeight * 2 - 1; }; addEventListener("pointermove", mv);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = () => {
      const dark = document.documentElement.dataset.theme !== "light"; if (!reduce) t += .012;
      x.clearRect(0, 0, S, S); x.globalCompositeOperation = dark ? "lighter" : "source-over";
      const g = x.createRadialGradient(C, C, 0, C, C, C * .8); g.addColorStop(0, dark ? "rgba(203,233,253,.5)" : "rgba(55,129,252,.4)"); g.addColorStop(.3, "rgba(25,81,252,.35)"); g.addColorStop(1, "transparent"); x.fillStyle = g; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) { const k = Math.sin(t + i * .3 + m.y) * .5 + .5; x.save(); x.translate(C, C); x.rotate(t * .6 + i * .4 + m.x * .5); x.beginPath(); x.ellipse(0, 0, 230, 60 + k * 150, i * .2 + t * .2, 0, 6.28); x.strokeStyle = `rgba(${55 + i * 10},${129 + i * 4},252,${.18 + k * .25})`; x.lineWidth = 2; x.stroke(); x.restore(); }
      raf = requestAnimationFrame(f);
    }; f();
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", mv); };
  }, []);
  return <canvas ref={ref} width={680} height={680} aria-hidden style={{ width: "100%", height: "100%" }} />;
}
