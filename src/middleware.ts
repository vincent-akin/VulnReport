import { createServerClient, type CookieOptions } from "@supabase/ssr";
type C = { name: string; value: string; options: CookieOptions }[];
import { NextResponse, type NextRequest } from "next/server";
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(), setAll: (l: C) => { l.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req }); l.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); } },
  });
  const { data: { user } } = await sb.auth.getUser();
  if (!user && !["/login", "/signup", "/forgot-password", "/auth/callback"].some(p => req.nextUrl.pathname.startsWith(p)) && !req.nextUrl.pathname.startsWith("/api/worker") && !req.nextUrl.pathname.startsWith("/api/webhooks")) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(req.nextUrl.pathname)}`, req.url));
  if (user && !["/mfa", "/login"].some(p => req.nextUrl.pathname.startsWith(p)) && !req.nextUrl.pathname.startsWith("/api/")) {
    const { data: a } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a && a.nextLevel === "aal2" && a.currentLevel !== "aal2") return NextResponse.redirect(new URL("/mfa", req.url));
  }
  return res;
}
export const config = { matcher: ["/((?!_next|favicon.ico).*)"] };
