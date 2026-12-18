import ImportForm from "@/components/ImportForm";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
export const maxDuration = 60;
export default async function ImportPage() {
  const { sb, role } = await currentOrg();
  if (!allowed("writeAssessments", role)) return <div className="view"><h1>Import scan</h1><p>Your role cannot import scans. Ask an owner or admin for analyst access.</p></div>;
  const { data } = await sb.from("assessments").select("id,name").order("created_at", { ascending: false });
  return <div className="view"><h1>Import scan</h1><p style={{ marginBottom: 16 }}>Nmap XML is parsed on the server. Nothing is run against your targets.</p><ImportForm assessments={data ?? []} /></div>;
}
