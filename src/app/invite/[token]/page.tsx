import { createHash } from "crypto";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
export default async function Invite({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ e?: string }> }) {
  const { token } = await params; const { e } = await searchParams;
  async function accept() {
    "use server";
    if (!/^[0-9a-f]{64}$/.test(token)) redirect(`/invite/${token}?e=1`);
    const sb = await supabaseServer();
    const { error } = await sb.rpc("accept_invitation", { p_hash: createHash("sha256").update(token).digest("hex") });
    redirect(error ? `/invite/${token}?e=${encodeURIComponent(error.message.slice(0, 120))}` : "/dashboard");
  }
  return <form action={accept} className="box"><h1>Join organization</h1><p>Accept this invitation using the email address it was sent to.</p>{e && <p role="alert" style={{ color: "var(--c)" }}>{e === "1" ? "Invalid invitation link." : e}</p>}<button className="btn">Accept invitation</button></form>;
}
