import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
async function create(f: FormData) {
  "use server";
  const v = z.object({ name: z.string().trim().min(2).max(80), slug: z.string().regex(/^[a-z0-9-]{3,40}$/) }).safeParse({ name: f.get("name"), slug: slugify(String(f.get("slug") || f.get("name") || "")) });
  if (!v.success) redirect("/onboarding?e=invalid");
  const sb = await supabaseServer(); const { error } = await sb.rpc("create_organization", { p_name: v.data.name, p_slug: v.data.slug });
  if (error) {
    console.error("create_organization failed:", error.code, error.message);
    const detail = process.env.NODE_ENV !== "production" ? `&d=${encodeURIComponent(`${error.code ?? ""} ${error.message}`.slice(0, 200))}` : "";
    redirect(`/onboarding?e=${error.code === "23505" ? "taken" : error.code === "23503" ? "profile" : error.message.includes("quota_exceeded") ? "quota" : error.code === "42883" || error.code === "PGRST202" ? "migrations" : "failed"}${detail}`);
  }
  redirect("/dashboard");
}
const MSG: Record<string, string> = { invalid: "Enter a name (2 to 80 characters) and a slug of 3 to 40 lowercase letters, numbers or dashes.", taken: "That URL slug is already taken. Try another.", profile: "Your account profile is missing. Run migration 0010 in Supabase, then try again.", quota: "Your plan does not allow another organization.", migrations: "The database functions are missing. Run all migrations (0001 to 0010) in order.", failed: "Could not create the organization. Check the terminal running the app for the exact error." };
export default async function Onboarding({ searchParams }: { searchParams: Promise<{ e?: string; d?: string }> }) {
  const { e, d } = await searchParams;
  const sb = await supabaseServer(); const { data: have } = await sb.from("organization_memberships").select("id").eq("status", "active").limit(1);
  if (have?.length) redirect("/dashboard"); // you already belong to an organization
  return <form action={create} className="box"><h1>Create your organization</h1>{e && <p role="alert" style={{ color: "var(--c)" }}>{MSG[e] ?? MSG.failed}{d && <><br /><small className="mono">{d}</small></>}</p>}<input name="name" placeholder="Organization name" required /><input name="slug" placeholder="url-slug (optional)" pattern="[a-z0-9\-]{3,40}" /><button className="btn">Create</button></form>;
}
