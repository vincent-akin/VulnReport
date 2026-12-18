import InviteForm from "@/components/InviteForm";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { changeRole, removeMember } from "./actions";
export default async function Members() {
  const { sb, role } = await currentOrg(); const admin = allowed("manageMembers", role);
  const { data } = await sb.from("organization_memberships").select("id,role,status,joined_at,profiles(display_name)").order("joined_at");
  return <div className="view"><h1>Members</h1><p style={{ marginBottom: 16 }}>Your role: {role}</p>{admin && <InviteForm />}
    <div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Name</th><th>Role</th><th>Joined</th><th /></tr></thead><tbody>{data?.map(m => <tr key={m.id}><td>{(m.profiles as unknown as { display_name: string } | null)?.display_name ?? "Member"}</td>
      <td>{admin ? <form action={changeRole.bind(null, m.id)} style={{ display: "flex", gap: 6 }}><select name="role" defaultValue={m.role}>{["owner", "admin", "analyst", "reviewer"].map(r => <option key={r}>{r}</option>)}</select><button className="btn">Save</button></form> : m.role}</td>
      <td>{new Date(m.joined_at).toLocaleDateString()}</td><td>{admin && <form action={removeMember.bind(null, m.id)}><button className="btn">Remove</button></form>}</td></tr>)}</tbody></table></div></div>;
}
