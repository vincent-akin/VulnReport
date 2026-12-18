import "server-only";
// Sends mail through Resend when RESEND_API_KEY and EMAIL_FROM are set. Returns false when email is not configured or fails.
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM; if (!key || !from) return false;
  try { const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, subject, text }), signal: AbortSignal.timeout(10000) }); return r.ok; } catch { return false; }
}
