"use client";
import { useEffect, useState } from "react";
export type Banner = { id: string; level: string; text: string };
export default function Banners({ items }: { items: Banner[] }) {
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => { try { setHidden(JSON.parse(sessionStorage.getItem("dismissed") ?? "[]")); } catch {} }, []);
  const hide = (id: string) => { const n = [...hidden, id]; setHidden(n); try { sessionStorage.setItem("dismissed", JSON.stringify(n)); } catch {} };
  return <>{items.filter(b => !hidden.includes(b.id)).map(b => <div key={b.id} role="status" style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 20px", background: b.level === "critical" ? "rgba(255,77,109,.2)" : b.level === "warning" ? "rgba(255,210,63,.18)" : "rgba(55,129,252,.18)", borderBottom: "1px solid var(--line)" }}><span style={{ flex: 1 }}>{b.text}</span><button className="ibtn" aria-label="Dismiss" onClick={() => hide(b.id)}>×</button></div>)}</>;
}
