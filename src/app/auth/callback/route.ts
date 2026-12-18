import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
export async function GET(req: Request) {
  const u = new URL(req.url), code = u.searchParams.get("code"), n = u.searchParams.get("next") ?? "/dashboard";
  if (code) { const sb = await supabaseServer(); const { error } = await sb.auth.exchangeCodeForSession(code); if (error) return NextResponse.redirect(new URL("/login?e=1", u.origin)); }
  return NextResponse.redirect(new URL(/^\/[^/\\]/.test(n) ? n : "/dashboard", u.origin));
}
