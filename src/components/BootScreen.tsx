"use client";
import { useEffect, useState } from "react";
const STEPS = ["booting secure kernel…", "loading threat signatures…", "verifying tls chain…", "workspace unlocked"];
export default function BootScreen() {
  const [i, setI] = useState(0), [on, setOn] = useState(false);
  useEffect(() => { try { if (sessionStorage.getItem("booted")) return; sessionStorage.setItem("booted", "1"); } catch {} setOn(true);
    const id = setInterval(() => setI(n => n + 1), 500); const end = setTimeout(() => setOn(false), 2300); return () => { clearInterval(id); clearTimeout(end); }; }, []);
  if (!on) return null;
  return <div className="boot" role="status" aria-live="polite"><svg viewBox="0 0 64 72" width="96"><path d="M32 4 58 14v22c0 16-11 27-26 32C17 63 6 52 6 36V14z" /><path d="M20 36l8 8 16-17" /></svg><div className="mono">{STEPS[Math.min(i, 3)]}</div><div className="bar"><i style={{ width: `${Math.min(i + 1, 4) * 25}%` }} /></div></div>;
}
