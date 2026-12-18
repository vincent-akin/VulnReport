
import { notFound } from "next/navigation";
import { currentOrg } from "@/lib/org";
import { allowed } from "@/lib/permissions";
import { processImport } from "../actions";
import { matchCves } from "../../findings/actions";
import ImportForm from "@/components/ImportForm";

export default async function Assessment({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { sb, role } = await currentOrg();
  const canWrite = allowed("writeAssessments", role);

  const { data: a } = await sb
    .from("assessments")
    .select("id,name,status,scope_description")
    .eq("id", id)
    .maybeSingle();

  if (!a) notFound();

  const { data: imps } = await sb
    .from("scan_imports")
    .select("id,original_filename,status,file_size_bytes,warnings,created_at")
    .eq("assessment_id", id)
    .order("created_at", { ascending: false });

  const { data: assets } = await sb
    .from("assets")
    .select("id,ip,hostname,os_guess,state,services(port,state)")
    .eq("assessment_id", id)
    .order("ip");

  return (
    <div className="view">
      <h1>{a.name}</h1>
      <p style={{ marginBottom: 16 }}>
        {a.scope_description || "No scope description."}
      </p>

      {canWrite && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2>Import Nmap XML</h2>
          <ImportForm
            assessments={[{ id: a.id, name: a.name }]}
            lockTo={a.id}
          />
        </div>
      )}

      {canWrite && !!assets?.length && (
        <form action={matchCves.bind(null, id)} style={{ marginBottom: 16 }}>
          <button className="btn">
            Match CVEs (up to 4 products per run)
          </button>
        </form>
      )}

      <div className="card" style={{ marginBottom: 16, overflowX: "auto" }}>
        <h2>Imports</h2>
        <table>
          <thead>
            <tr>
              <th>File</th>
              <th>Status</th>
              <th>Size</th>
              <th>Notes</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {imps?.map((i) => (
              <tr key={i.id}>
                <td>{i.original_filename}</td>
                <td>{i.status}</td>
                <td>{Math.round((i.file_size_bytes ?? 0) / 1024)} KB</td>
                <td>{(i.warnings as string[]).join(", ")}</td>
                <td>
                  {canWrite &&
                    (i.status === "queued" || i.status === "failed") && (
                      <form action={processImport.bind(null, i.id)}>
                        <button className="btn">
                          {i.status === "failed" ? "Retry" : "Queue now"}
                        </button>
                      </form>
                    )}
                </td>
              </tr>
            ))}
            {!imps?.length && (
              <tr>
                <td colSpan={5}>No imports yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ overflowX: "auto" }}>
        <h2>Assets ({assets?.length ?? 0})</h2>
        <table>
          <thead>
            <tr>
              <th>IP</th>
              <th>Hostname</th>
              <th>OS guess</th>
              <th>Open ports</th>
            </tr>
          </thead>
          <tbody>
            {assets?.map((h) => (
              <tr key={h.id}>
                <td>{h.ip}</td>
                <td>{h.hostname ?? "-"}</td>
                <td>{h.os_guess ?? "-"}</td>
                <td>
                  {(h.services as { state: string }[]).filter(
                    (s) => s.state === "open"
                  ).length}
                </td>
              </tr>
            ))}
            {!assets?.length && (
              <tr>
                <td colSpan={4}>Process an import to build the inventory.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
