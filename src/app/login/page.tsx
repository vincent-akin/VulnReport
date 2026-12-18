import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
const safe = (n: FormDataEntryValue | null) => (typeof n === "string" && /^\/[^/\\]/.test(n) ? n : "/dashboard");
async function signIn(f: FormData) { "use server"; const sb = await supabaseServer(); const { error } = await sb.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) }); redirect(error ? "/login?e=1" : safe(f.get("next"))); }
export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string; next?: string }> }) {
  const { e, next } = await searchParams;
  const { data: { user } } = await (await supabaseServer()).auth.getUser(); if (user) redirect(safe(next ?? null)); // already signed in
  return <form className="box"><h1>VulnReport</h1>{e && <p role="alert">Sign-in failed. Check your details.</p>}<input type="hidden" name="next" value={next ?? ""} />
    <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" minLength={10} required />
    <button className="btn" formAction={signIn}>Sign in</button><a href="/forgot-password">Forgot password?</a><a href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} style={{ textDecoration: "underline" }}>New here? Create an account</a></form>;
}
