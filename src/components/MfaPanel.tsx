"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
type Enroll = { id: string; qr: string; secret: string };
export default function MfaPanel() {
  const sb = supabaseBrowser(); const [factor, setFactor] = useState<string | null>(null), [en, setEn] = useState<Enroll | null>(null), [code, setCode] = useState(""), [msg, setMsg] = useState("");
  const load = async () => { const { data } = await sb.auth.mfa.listFactors(); setFactor(data?.totp?.[0]?.id ?? null); };
  useEffect(() => { load(); }, []);
  const start = async () => { setMsg(""); const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp" }); if (error || !data) return setMsg("Could not start setup"); setEn({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret }); };
  const confirm = async () => { if (!en) return; const ch = await sb.auth.mfa.challenge({ factorId: en.id }); if (ch.error) return setMsg("Could not verify"); const v = await sb.auth.mfa.verify({ factorId: en.id, challengeId: ch.data.id, code }); if (v.error) return setMsg("That code is not right"); setEn(null); setCode(""); setMsg("Two-factor authentication is on."); load(); };
  const off = async () => { if (!factor) return; const { error } = await sb.auth.mfa.unenroll({ factorId: factor }); setMsg(error ? "Could not turn it off. Sign in again with your code first." : "Two-factor authentication is off."); load(); };
  return <div className="card" style={{ display: "grid", gap: 10 }}><h2>Two-factor authentication</h2><p>{factor ? "On: an authenticator app code is required at sign-in." : "Add an authenticator app for a second sign-in step."}</p>
    {!factor && !en && <button className="btn" style={{ justifySelf: "start" }} onClick={start}>Set up authenticator app</button>}
    {en && <><img src={en.qr} alt="QR code to scan with your authenticator app" width={160} height={160} style={{ background: "#fff", padding: 8, borderRadius: 8 }} /><p className="mono">Or enter this key: {en.secret}</p><input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="6-digit code" /><button className="btn" style={{ justifySelf: "start" }} onClick={confirm}>Verify and enable</button></>}
    {factor && <button className="btn" style={{ justifySelf: "start" }} onClick={off}>Turn off</button>}{msg && <p role="status">{msg}</p>}</div>;
}
