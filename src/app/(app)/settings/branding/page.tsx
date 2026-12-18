import { currentOrg } from "@/lib/org";
import { entitlement } from "@/lib/entitlements";
import { saveBranding } from "../actions";
export default async function Page() {
  const { sb, orgId, role } = await currentOrg(); const ent = await entitlement(sb, orgId, "report_branding");
  const { data: b } = await sb.from("org_branding").select("brand_name,accent_color,footer_text").eq("organization_id", orgId).maybeSingle();
  if (!ent.enabled) return <div className="view"><h1>Report branding</h1><p>Custom branding is available on the Professional and Team plans. See Billing.</p></div>;
  return <div className="view"><h1>Report branding</h1><form action={saveBranding} className="card" style={{ display: "grid", gap: 10, maxWidth: 480, marginTop: 16 }}><input name="name" placeholder="Brand name" defaultValue={b?.brand_name ?? ""} maxLength={80} /><label>Accent colour <input name="color" type="color" defaultValue={b?.accent_color ?? "#1951fc"} style={{ padding: 2, height: 40 }} /></label><input name="footer" placeholder="Footer text, e.g. Confidential" defaultValue={b?.footer_text ?? ""} maxLength={200} />{role === "owner" || role === "admin" ? <button className="btn" style={{ justifySelf: "start" }}>Save</button> : <p>Only owners and admins can change branding.</p>}</form></div>;
}
