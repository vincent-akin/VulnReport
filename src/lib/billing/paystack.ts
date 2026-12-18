import { createHmac, timingSafeEqual } from "crypto";
const API = "https://api.paystack.co";
const key = () => { const k = process.env.PAYSTACK_SECRET_KEY; if (!k) throw new Error("Billing is not configured"); return k; };
export function validSignature(raw: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const want = createHmac("sha512", secret).update(raw).digest("hex");
  return want.length === signature.length && timingSafeEqual(Buffer.from(want), Buffer.from(signature));
}
export function periodEnd(start: Date, interval: "month" | "year") {
  const day = start.getUTCDate(), d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1, start.getUTCHours(), start.getUTCMinutes(), start.getUTCSeconds()));
  if (interval === "year") d.setUTCFullYear(d.getUTCFullYear() + 1); else d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d; // clamp, so Jan 31 + 1 month = Feb 28
}
export async function initialize(p: { email: string; amount: number; currency: string; reference: string; callback_url: string; metadata: Record<string, string> }) {
  const r = await fetch(`${API}/transaction/initialize`, { method: "POST", headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" }, body: JSON.stringify(p), signal: AbortSignal.timeout(15000) });
  const j = await r.json(); if (!r.ok || !j.status) throw new Error("Could not start checkout");
  return j.data.authorization_url as string;
}
export async function chargeAuthorization(p: { email: string; amount: number; currency: string; reference: string; authorization_code: string }) {
  const r = await fetch(`${API}/transaction/charge_authorization`, { method: "POST", headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" }, body: JSON.stringify(p), signal: AbortSignal.timeout(20000) });
  const j = await r.json(); return r.ok && j.status && j.data?.status === "success";
}
export async function verify(reference: string) {
  const r = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${key()}` }, signal: AbortSignal.timeout(15000) });
  const j = await r.json(); if (!r.ok || !j.status) throw new Error("Could not verify payment");
  return j.data as { status: string; amount: number; currency: string; reference: string };
}
