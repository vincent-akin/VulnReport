import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/admin";
export default async function Page() {
  const { admin } = await requirePlatformAdmin(); const { data } = await admin.from("support_grants").select("id,organization_id,reason,expires_at,organizations(name)").is("revoked_at", null).gt("expires_at", new Date().toISOString());
  return <div className="view"><h1>Support access</h1><p style={{ marginBottom: 16 }}>You can open a workspace only while its owner has an active grant. Every view is written to that organization&apos;s audit log.</p><div className="card">{data?.map(g => <p key={g.id}><Link href={`/admin/support/${g.organization_id}`}>{(g.organizations as unknown as { name: string }).name}</Link> · until {new Date(g.expires_at).toLocaleString()} · {g.reason}</p>)}{!data?.length && <p>No active grants.</p>}</div></div>;
}
