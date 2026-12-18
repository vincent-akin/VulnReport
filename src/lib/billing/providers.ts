import { createHmac, timingSafeEqual } from "crypto";
import { initialize as psInit, verify as psVerify } from "./paystack";
export type Verified = { ok: boolean; amount: number; currency: string; authorization?: { code: string; last4: string | null; card_type: string | null; exp_month: string | null; exp_year: string | null } };
export type ProviderId = "paystack" | "stripe" | "flutterwave";
export type InitArgs = { email: string; amount: number; currency: string; reference: string; callbackUrl: string; title: string };
export type Provider = { id: ProviderId; init(a: InitArgs): Promise<string>; verify(reference: string, hint?: string): Promise<Verified> };
const env = (k: string) => { const v = process.env[k]; if (!v) throw new Error("Billing is not configured"); return v; };
const eq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const paystack: Provider = {
  id: "paystack",
  init: a => psInit({ email: a.email, amount: a.amount, currency: a.currency, reference: a.reference, callback_url: a.callbackUrl, metadata: {} }),
  async verify(reference) { const d = await psVerify(reference) as any; const au = d.authorization; return { ok: d.status === "success", amount: d.amount, currency: d.currency, authorization: au?.reusable && au.authorization_code ? { code: au.authorization_code, last4: au.last4 ?? null, card_type: au.card_type ?? null, exp_month: au.exp_month ?? null, exp_year: au.exp_year ?? null } : undefined }; },
};
export const stripe: Provider = {
  id: "stripe",
  async init(a) {
    const b = new URLSearchParams({ mode: "payment", success_url: a.callbackUrl, cancel_url: a.callbackUrl.replace("paid=1", "cancelled=1"), customer_email: a.email, client_reference_id: a.reference, "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": a.currency.toLowerCase(), "line_items[0][price_data][unit_amount]": String(a.amount), "line_items[0][price_data][product_data][name]": a.title });
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Content-Type": "application/x-www-form-urlencoded" }, body: b, signal: AbortSignal.timeout(15000) });
    const j = await r.json(); if (!r.ok || !j.url) throw new Error("Could not start checkout"); return j.url as string;
  },
  async verify(_ref, sessionId) {
    if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) throw new Error("missing session");
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, { headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` }, signal: AbortSignal.timeout(15000) });
    const j = await r.json(); if (!r.ok) throw new Error("Could not verify payment"); return { ok: j.payment_status === "paid", amount: j.amount_total, currency: String(j.currency).toUpperCase() };
  },
};
export const flutterwave: Provider = {
  id: "flutterwave",
  async init(a) {
    const r = await fetch("https://api.flutterwave.com/v3/payments", { method: "POST", headers: { Authorization: `Bearer ${env("FLW_SECRET_KEY")}`, "Content-Type": "application/json" }, body: JSON.stringify({ tx_ref: a.reference, amount: a.amount / 100, currency: a.currency, redirect_url: a.callbackUrl, customer: { email: a.email }, customizations: { title: a.title } }), signal: AbortSignal.timeout(15000) });
    const j = await r.json(); if (!r.ok || !j.data?.link) throw new Error("Could not start checkout"); return j.data.link as string;
  },
  async verify(reference) {
    const r = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${env("FLW_SECRET_KEY")}` }, signal: AbortSignal.timeout(15000) });
    const j = await r.json(); if (!r.ok) throw new Error("Could not verify payment"); return { ok: j.data?.status === "successful", amount: Math.round(Number(j.data?.amount) * 100), currency: String(j.data?.currency) };
  },
};
export const providers: Record<ProviderId, Provider> = { paystack, stripe, flutterwave };
export const activeProvider = (): Provider => providers[(process.env.BILLING_PROVIDER as ProviderId) in providers ? (process.env.BILLING_PROVIDER as ProviderId) : "paystack"];
// Webhook authenticity checks
export function stripeSignatureValid(raw: string, header: string | null, secret: string, now = Date.now(), toleranceSec = 300) {
  if (!header) return false; const p = Object.fromEntries(header.split(",").map(x => x.split("=") as [string, string])); if (!p.t || !p.v1) return false;
  if (Math.abs(now / 1000 - Number(p.t)) > toleranceSec) return false;
  return eq(createHmac("sha256", secret).update(`${p.t}.${raw}`).digest("hex"), p.v1);
}
export const flutterwaveHashValid = (header: string | null, secret: string) => !!header && eq(header, secret);
