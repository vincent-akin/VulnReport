import Shell from "@/components/Shell";
import Banners, { type Banner } from "@/components/Banners";
import { currentOrg } from "@/lib/org";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { sb, orgId, orgName } = await currentOrg();
  const [{ data: ann }, { data: sub }] = await Promise.all([sb.from("announcements").select("id,title,body,level").order("created_at", { ascending: false }).limit(3), sb.from("subscriptions").select("current_period_end,auto_renew,cancel_at_period_end").eq("organization_id", orgId).eq("status", "active").maybeSingle()]);
  const items: Banner[] = (ann ?? []).map(a => ({ id: a.id, level: a.level, text: `${a.title}: ${a.body}` }));
  if (sub?.current_period_end) { const d = Math.ceil((new Date(sub.current_period_end).getTime() - Date.now()) / 864e5); if (d <= 5) items.push({ id: "sub-" + sub.current_period_end, level: "warning", text: d >= 0 ? `Your plan ends in ${d} day(s). Check Billing.` : "Your plan has ended. Renew under Billing to restore your limits." }); }
  const { data: isAdmin } = await sb.rpc("is_platform_admin");
  return <Shell orgName={orgName} isAdmin={isAdmin === true} banners={<Banners items={items} />}>{children}</Shell>;
}
