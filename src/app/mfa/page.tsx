"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
export default function Mfa() {
  const [code, setCode] = useState(""), [err, setErr] = useState(false);
  const go = async () => { const sb = supabaseBrowser(); const { data } = await sb.auth.mfa.listFactors(); const id = data?.totp?.[0]?.id; if (!id) return setErr(true);
    const ch = await sb.auth.mfa.challenge({ factorId: id }); if (ch.error) return setErr(true); const v = await sb.auth.mfa.verify({ factorId: id, challengeId: ch.data.id, code }); if (v.error) return setErr(true); location.href = "/dashboard"; };
  return <div className="box"><h1>Two-factor check</h1><p>Enter the 6-digit code from your authenticator app.</p>{err && <p role="alert">That code did not work.</p>}<input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoFocus /><button className="btn" onClick={go}>Verify</button></div>;
}
