import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
async function setPw(f: FormData) {
  "use server";
  const pw = String(f.get("password") ?? ""); if (pw.length < 10) redirect("/reset-password?e=1");
  const sb = await supabaseServer(); const { error } = await sb.auth.updateUser({ password: pw }); redirect(error ? "/reset-password?e=1" : "/dashboard");
}
export default async function Reset({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return <form action={setPw} className="box"><h1>Choose a new password</h1>{e && <p role="alert">Use at least 10 characters.</p>}<input name="password" type="password" minLength={10} required /><button className="btn">Update password</button></form>;
}
