import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { runImport } from "@/lib/importer";
import { runMaintenance } from "@/lib/maintenance";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
async function run(req: Request) {
  const secret = process.env.CRON_SECRET, got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  if (!secret || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAdmin(); const { data: jobs, error } = await sb.rpc("claim_jobs", { p_limit: 5 });
  if (error) return NextResponse.json({ error: "claim failed" }, { status: 500 });
  let done = 0, failed = 0;
  for (const j of jobs ?? []) {
    try { if (j.type === "import.process") await runImport(sb, j.payload.import_id); await sb.from("jobs").update({ status: "done", finished_at: new Date().toISOString(), last_error: null }).eq("id", j.id); done++; }
    catch (e) { const final = j.attempts >= j.max_attempts; await sb.from("jobs").update({ status: final ? "failed" : "queued", locked_at: null, last_error: String(e instanceof Error ? e.message : e).slice(0, 500), run_after: new Date(Date.now() + 60_000 * 2 ** j.attempts).toISOString(), finished_at: final ? new Date().toISOString() : null }).eq("id", j.id); failed++; }
  }
  const maintenance = await runMaintenance(sb).catch(() => null);
  return NextResponse.json({ claimed: jobs?.length ?? 0, done, failed, maintenance });
}
export const GET = run, POST = run;
