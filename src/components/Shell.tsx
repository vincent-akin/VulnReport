"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import ThemeToggle from "./ThemeToggle";
import Effects from "./Effects";
import BootScreen from "./BootScreen";
import { signOut } from "@/app/(app)/account/actions";
const NAV = [
  ["/dashboard", "Dashboard", <path key="a" d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />],
  ["/assessments", "Assessments", <path key="b" d="M9 4h6M9 4a2 2 0 0 0-2 2H5v14h14V6h-2a2 2 0 0 0-2-2M9 12l2 2 4-4" />],
  ["/import", "Import scan", <path key="m" d="M12 16V4M7 9l5-5 5 5M4 20h16" />],
  ["/findings", "Findings", <path key="c" d="M12 3l9 16H3zM12 10v4M12 17h.01" />],
  ["/radar", "Threat radar", <path key="g" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 12l6-5M12 16a4 4 0 1 0 0-8" />],
  ["/reports", "Reports", <path key="d" d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" />],
  ["/analytics", "Analytics", <path key="j" d="M4 20V10M10 20V4M16 20v-8M22 20H2" />],
  ["/billing", "Billing", <path key="h" d="M3 7h18v10H3zM3 11h18M7 15h3" />],
  ["/members", "Members", <path key="e" d="M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" />],
  ["/audit", "Audit log", <path key="f" d="M4 5h16M4 10h16M4 15h10M4 20h7" />],
  ["/settings", "Settings", <path key="k" d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v2l-2 1 1 3 2-.5L7.5 19l-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z" />],
  ["/account", "Account", <path key="i" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />],
] as const;
export default function Shell({ orgName, isAdmin, banners, children }: { orgName: string; isAdmin: boolean; banners?: React.ReactNode; children: React.ReactNode }) {
  const [col, setCol] = useState(false); const path = usePathname();
  return <><BootScreen /><Effects /><div className={`shell ${col ? "col" : ""}`}>
    <aside className="side"><div className="brand"><svg className="ic" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg><span>VulnReport</span></div>
      {NAV.map(([href, label, icon]) => <Link key={href} href={href} className={`nav ${path.startsWith(href) ? "on" : ""}`} data-tip={label}><svg className="ic" viewBox="0 0 24 24">{icon}</svg><span>{label}</span></Link>)}
      {isAdmin && <Link href="/admin" className={`nav ${path.startsWith("/admin") ? "on" : ""}`} data-tip="Platform admin"><svg className="ic" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4" /></svg><span>Platform admin</span></Link>}
      <div className="nav" style={{ marginTop: "auto" }}><i className="pulse" /><span>Encrypted session</span></div></aside>
    <div><header className="top"><button className="ibtn" onClick={() => setCol(!col)} aria-label="Toggle sidebar"><svg className="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h16" /></svg></button><b>{orgName}</b><span style={{ flex: 1 }} /><ThemeToggle /><form action={signOut}><button className="ibtn" aria-label="Sign out" title="Sign out"><svg className="ic" viewBox="0 0 24 24"><path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" /></svg></button></form></header>{banners}{children}</div></div></>;
}
