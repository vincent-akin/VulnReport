import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { flutterwaveHashValid } from "@/lib/billing/providers";
import { handleFailure, handleSuccess } from "@/lib/billing/activate";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const secret = process.env.FLW_SECRET_HASH, raw = await req.text();
  if (!secret || !flutterwaveHashValid(req.headers.get("verif-hash"), secret)) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  const evt = JSON.parse(raw) as { event: string; data: { id?: number; tx_ref?: string; status?: string } }, ref = evt.data?.tx_ref, sb = supabaseAdmin();
  const { error: dup } = await sb.from("webhook_events").insert({ provider: "flutterwave", event_key: `${evt.event}:${evt.data?.id ?? ref}`, payload: evt });
  if (dup) return NextResponse.json({ ok: true, duplicate: true });
  if (ref && evt.event === "charge.completed") { if (evt.data.status === "successful") await handleSuccess(sb, "flutterwave", ref); else await handleFailure(sb, "flutterwave", ref); }
  return NextResponse.json({ ok: true });
}
