import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
const safe = (n: unknown) => (typeof n === "string" && /^\/[^/\\]/.test(n) ? n : "/dashboard");
async function signUp(f: FormData) {
  "use server";
  const next = safe(f.get("next")), q = (e: string) => `/signup?e=${e}${next !== "/dashboard" ? `&next=${encodeURIComponent(next)}` : ""}`;
  const v = z.object({ email: z.string().trim().email().max(200), password: z.string().min(10).max(200), confirm: z.string() }).safeParse({ email: f.get("email"), password: f.get("password"), confirm: f.get("confirm") });
  if (!v.success) redirect(q("invalid"));
  if (v.data.password !== v.data.confirm) redirect(q("match"));
  const h = await headers(), host = h.get("x-forwarded-host") ?? h.get("host"), site = process.env.NEXT_PUBLIC_SITE_URL ?? `${host?.startsWith("localhost") ? "http" : "https"}://${host}`;
  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signUp({ email: v.data.email, password: v.data.password, options: { emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}` } });
  if (error) { console.error("signUp failed:", error.status, error.message); redirect(q(error.message.toLowerCase().includes("password") ? "weak" : "failed")); }
  if (data.session) redirect(next); // email confirmation is off: signed in straight away
  redirect("/signup?sent=1"); // confirmation required. The same message is shown whether or not the email already has an account.
}
const MSG: Record<string, string> = { invalid: "Enter a valid email and a password of at least 10 characters.", match: "The two passwords do not match.", weak: "That password was rejected as too weak. Try a longer one.", failed: "Could not create the account. Please try again in a moment." };
export default async function Signup({ searchParams }: { searchParams: Promise<{ e?: string; sent?: string; next?: string }> }) {
  const { e, sent, next } = await searchParams;
  const { data: { user } } = await (await supabaseServer()).auth.getUser(); if (user) redirect(safe(next));
  if (sent) return <div className="box"><h1>Check your email</h1><p>If this address can be registered, we have sent a confirmation link. Open it to finish creating your account. Already have an account? <Link href="/login" style={{ textDecoration: "underline" }}>Sign in</Link>.</p></div>;
  return <form action={signUp} className="box"><h1>Create account</h1>{e && <p role="alert" style={{ color: "var(--c)" }}>{MSG[e] ?? MSG.failed}</p>}<input type="hidden" name="next" value={next ?? ""} />
    <input name="email" type="email" placeholder="Email" autoComplete="email" required /><input name="password" type="password" placeholder="Password (10+ characters)" minLength={10} autoComplete="new-password" required /><input name="confirm" type="password" placeholder="Confirm password" minLength={10} autoComplete="new-password" required />
    <button className="btn">Create account</button><p>Already registered? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} style={{ textDecoration: "underline" }}>Sign in</Link></p></form>;
}
