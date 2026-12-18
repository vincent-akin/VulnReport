"use client";
import { useActionState } from "react";
import { invite, type InviteState } from "@/app/(app)/members/actions";
export default function InviteForm() {
  const [s, act, pending] = useActionState<InviteState, FormData>(invite, null);
  return <form action={act} className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}><b>Invite a teammate</b>
    <input name="email" type="email" placeholder="Email" required /><select name="role" defaultValue="analyst"><option value="admin">admin</option><option value="analyst">analyst</option><option value="reviewer">reviewer</option><option value="owner">owner</option></select>
    <button className="btn" disabled={pending} style={{ justifySelf: "start" }}>{pending ? "Creating…" : "Create invite link"}</button>
    {s?.error && <p role="alert" style={{ color: "var(--c)" }}>{s.error}</p>}
    {s?.emailed && <p>An email with the link was sent.</p>}{s?.link && <p>You can also share this link with them once, it expires in 7 days and works only for that email address:<br /><input readOnly value={s.link} onFocus={e => e.currentTarget.select()} /></p>}</form>;
}
