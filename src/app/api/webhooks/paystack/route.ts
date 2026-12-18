import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { validSignature } from "@/lib/billing/paystack";
import { handleFailure, handleSuccess } from "@/lib/billing/activate";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY, raw = await req.text();
  if (!secret || !validSignature(raw, req.headers.get("x-paystack-signature"), secret)) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  const evt = JSON.parse(raw) as { event: string; data: { id?: number; reference?: string } }, ref = evt.data?.reference, sb = supabaseAdmin();
  const { error: dup } = await sb.from("webhook_events").insert({ provider: "paystack", event_key: `${evt.event}:${evt.data?.id ?? ref}`, payload: evt });
  if (dup) return NextResponse.json({ ok: true, duplicate: true });
  if (ref && evt.event === "charge.success") await handleSuccess(sb, "paystack", ref);
  else if (ref && evt.event === "charge.failed") await handleFailure(sb, "paystack", ref);
  return NextResponse.json({ ok: true });
}
