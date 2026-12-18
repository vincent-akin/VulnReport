import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { checkout, setRenewal } from "./actions";
import { supabaseAdmin } from "@/lib/supabase/admin";
export default async function Billing({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams; const { sb, orgId, role } = await currentOrg(); const can = allowed("manageMembers", role), now = new Date().toISOString();
  const [{ data: plans }, { data: prices }, { data: sub }, { data: pays }] = await Promise.all([
    sb.from("plans").select("id,code,name,description").eq("status", "active").order("sort"),
    sb.from("plan_price_versions").select("plan_id,currency,amount_minor_units,billing_interval").lte("effective_from", now).or(`effective_until.is.null,effective_until.gt.${now}`),
    sb.from("subscriptions").select("plan_id,status,current_period_end,auto_renew,cancel_at_period_end,plans(name)").eq("organization_id", orgId).eq("status", "active").gt("current_period_end", now).maybeSingle(),
    sb.from("payments").select("id,amount_minor_units,currency,status,created_at").eq("organization_id", orgId).order("created_at", { ascending: false }).limit(10)]);
  const { data: pm } = can ? await supabaseAdmin().from("payment_methods").select("last4,card_type").eq("organization_id", orgId).maybeSingle() : { data: null };
  const renewing = !!sub && sub.auto_renew && !sub.cancel_at_period_end && !!pm;
  const cur = sub ? (sub.plans as unknown as { name: string }).name : "Free";
  return <div className="view"><h1>Billing</h1><p style={{ marginBottom: 16 }}>Current plan: <b style={{ color: "var(--tx)" }}>{cur}</b>{sub && ` · ${renewing ? "renews" : "ends"} ${new Date(sub.current_period_end!).toLocaleDateString()}`}{pm && ` · card ending ${pm.last4}`}</p>
    {sub && can && <form action={setRenewal.bind(null, !renewing)} style={{ marginBottom: 16 }}><button className="btn">{renewing ? "Cancel automatic renewal" : "Resume automatic renewal"}</button></form>}
    {paid && <p className="card" style={{ marginBottom: 16 }}>Thanks. Your plan activates when the payment provider confirms the payment, which usually takes a few moments. Refresh to check.</p>}
    <div className="grid">{plans?.map(p => { const pr = prices?.find(x => x.plan_id === p.id); const amt = pr ? (pr.amount_minor_units / 100).toLocaleString(undefined, { style: "currency", currency: pr.currency }) : "-";
      return <div key={p.id} className="card"><h2>{p.name}</h2><p>{p.description}</p><h1 style={{ margin: "8px 0" }}>{pr?.amount_minor_units ? amt : "Free"}<span style={{ fontSize: 13 }}>{pr?.amount_minor_units ? ` / ${pr.billing_interval}` : ""}</span></h1>
        {can && !!pr?.amount_minor_units && <form action={checkout} style={{ display: "grid", gap: 8 }}><input type="hidden" name="plan" value={p.id} /><input name="coupon" placeholder="Coupon code (optional)" /><button className="btn">Pay for {p.name}</button></form>}</div>; })}</div>
    <div className="card" style={{ marginTop: 16, overflowX: "auto" }}><h2>Payment history</h2><table><tbody>{pays?.map(x => <tr key={x.id}><td>{new Date(x.created_at).toLocaleDateString()}</td><td>{(x.amount_minor_units / 100).toLocaleString()} {x.currency}</td><td>{x.status}</td></tr>)}{!pays?.length && <tr><td>No payments yet.</td></tr>}</tbody></table></div></div>;
}
