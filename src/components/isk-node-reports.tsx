import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { latestPerNode, nodeReportsQuery, reportState } from "@/lib/node-reports";

export function ChainNodeReports({ asset }: { asset: "TXC" | "ISK" | "ZCU" }) {
  const { data = [], isPending, isError } = useQuery(nodeReportsQuery);
  const rows = latestPerNode(data.filter((report) => report.asset === asset));

  return (
    <div className="space-y-4">
      <Link to="/monitor/reports" className="text-primary underline underline-offset-4">All node reports</Link>
      {isError && <p role="alert">Current reports could not be refreshed. Try again shortly.</p>}
      {isPending ? <p>Loading {asset} reports…</p> : rows.length === 0 ? <p>No {asset} reports received yet. This is not proof of an outage.</p> : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-xs">
            <thead className="text-mono-label text-brass">
              <tr>{["Node", "Version", "Blocks / headers", "Peers", "Health", "Last report (UTC)"].map((label) => <th key={label} className="border-b border-border p-3 font-normal">{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((report) => (
                <tr key={report.node_key}>
                  <td className="p-3 text-foreground"><span className="block">{report.node_name || report.node_key}</span><span className="text-muted-foreground">{report.public_ip ?? "—"}</span></td>
                  <td className="p-3">{report.subversion ?? "—"}</td>
                  <td className="whitespace-nowrap p-3">{report.blocks?.toLocaleString("en-US") ?? "—"} / {report.headers?.toLocaleString("en-US") ?? "—"}</td>
                  <td className="p-3">{report.connections ?? "—"}</td>
                  <td className="p-3">{reportState(report) === "down" ? "Stale / failed" : reportState(report) === "warn" ? "Warning" : "Healthy"}</td>
                  <td className="whitespace-nowrap p-3">{new Date(report.reported_at).toISOString().replace("T", " ").slice(0, 19)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
export function IskNodeReports() { return <ChainNodeReports asset="ISK" />; }
