import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
async function send(f: FormData) {
  "use server";
  const h = await headers(), host = h.get("x-forwarded-host") ?? h.get("host"), site = process.env.NEXT_PUBLIC_SITE_URL ?? `${host?.startsWith("localhost") ? "http" : "https"}://${host}`;
  const sb = await supabaseServer(); await sb.auth.resetPasswordForEmail(String(f.get("email")), { redirectTo: `${site}/auth/callback?next=/reset-password` });
  redirect("/forgot-password?sent=1"); // same response whether or not the account exists
}
export default async function Forgot({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return <form action={send} className="box"><h1>Reset password</h1>{sent ? <p>If that email has an account, a reset link is on its way.</p> : <><input name="email" type="email" placeholder="Email" required /><button className="btn">Send reset link</button></>}</form>;
}
