import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { stripeSignatureValid } from "@/lib/billing/providers";
import { handleSuccess } from "@/lib/billing/activate";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET, raw = await req.text();
  if (!secret || !stripeSignatureValid(raw, req.headers.get("stripe-signature"), secret)) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  const evt = JSON.parse(raw) as { id: string; type: string; data: { object: { id: string; client_reference_id?: string } } }, sb = supabaseAdmin();
  const { error: dup } = await sb.from("webhook_events").insert({ provider: "stripe", event_key: evt.id, payload: evt });
  if (dup) return NextResponse.json({ ok: true, duplicate: true });
  const o = evt.data.object; if (evt.type === "checkout.session.completed" && o.client_reference_id) await handleSuccess(sb, "stripe", o.client_reference_id, o.id);
  return NextResponse.json({ ok: true });
}
