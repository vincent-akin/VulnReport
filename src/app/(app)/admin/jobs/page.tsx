import { requirePlatformAdmin } from "@/lib/admin";
import { retryJob } from "../actions";
export default async function Jobs() {
  const { admin } = await requirePlatformAdmin();
  const { data } = await admin.from("jobs").select("id,type,status,attempts,last_error,created_at").order("created_at", { ascending: false }).limit(100);
  return <div className="view"><h1>Jobs</h1><div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>Type</th><th>Status</th><th>Attempts</th><th>Last error</th><th>Created</th><th /></tr></thead><tbody>{data?.map(j => <tr key={j.id}><td>{j.type}</td><td>{j.status}</td><td>{j.attempts}</td><td>{j.last_error}</td><td>{new Date(j.created_at).toLocaleString()}</td><td>{j.status === "failed" && <form action={retryJob.bind(null, j.id)}><button className="btn">Retry</button></form>}</td></tr>)}{!data?.length && <tr><td colSpan={6}>No jobs.</td></tr>}</tbody></table></div></div>;
}
