import MfaPanel from "@/components/MfaPanel";
import { supabaseServer } from "@/lib/supabase/server";
import { deleteAccount, saveProfile } from "./actions";
const MSG: Record<string, string> = { confirm: "The email you typed did not match.", owner: "You are the only owner of an organization that has other members. Make someone else an owner first.", fail: "Could not delete the account. Try again." };
export default async function Account({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams; const sb = await supabaseServer(); const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("profiles").select("display_name").eq("id", user!.id).maybeSingle();
  return <div className="view"><h1>Account</h1><p style={{ marginBottom: 16 }}>{user?.email}</p><div className="grid">
    <form action={saveProfile} className="card" style={{ display: "grid", gap: 10 }}><h2>Profile</h2><input name="name" defaultValue={p?.display_name ?? ""} placeholder="Display name" required /><button className="btn" style={{ justifySelf: "start" }}>Save</button></form>
    <MfaPanel />
    <form action={deleteAccount} className="card" style={{ display: "grid", gap: 10 }}><h2>Delete account</h2><p>This permanently deletes your account. Organizations where you are the only member are deleted with all their data.</p>{e && <p role="alert" style={{ color: "var(--c)" }}>{MSG[e] ?? "Something went wrong."}</p>}<input name="email" type="email" placeholder="Type your email to confirm" required /><button className="btn">Delete my account</button></form></div></div>;
}
