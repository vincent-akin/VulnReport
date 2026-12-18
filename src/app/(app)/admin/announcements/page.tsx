import { requirePlatformAdmin } from "@/lib/admin";
import { createAnnouncement, toggleAnnouncement } from "../actions2";
export default async function Page() {
  const { admin } = await requirePlatformAdmin(); const { data } = await admin.from("announcements").select("id,title,level,active,ends_at").order("created_at", { ascending: false }).limit(30);
  return <div className="view"><h1>Announcements</h1><form action={createAnnouncement} className="card" style={{ display: "grid", gap: 8, margin: "16px 0" }}><input name="title" placeholder="Title" required /><textarea name="body" placeholder="Message" required /><select name="level"><option>info</option><option>warning</option><option>critical</option></select><input name="days" type="number" defaultValue={7} min={1} max={90} /><button className="btn" style={{ justifySelf: "start" }}>Publish</button></form>
    <div className="card"><table><tbody>{data?.map(a => <tr key={a.id}><td>{a.title}</td><td>{a.level}</td><td>{a.active ? "live" : "off"}</td><td>{a.ends_at ? new Date(a.ends_at).toLocaleDateString() : ""}</td><td><form action={toggleAnnouncement.bind(null, a.id, !a.active)}><button className="btn">{a.active ? "Turn off" : "Turn on"}</button></form></td></tr>)}</tbody></table></div></div>;
}
