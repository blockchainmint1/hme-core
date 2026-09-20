import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { fmtAgo, fmtInt } from "@/lib/monitor-types";
import {
  KNOWN_NODES,
  knownNodeFor,
  latestPerNode,
  nodeReportsQuery,
  reportState,
  type NodeReport,
} from "@/lib/node-reports";

const title = "Node Self-Reports — TEXITcoin, Iskander, ZeroChill";
const description =
  "Every node that runs the honest.money reporting agent posts its own version, block height, peer count, disk space and Send To Many readiness here every 15 minutes.";

export const Route = createFileRoute("/monitor/reports")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportsPage,
});

const INSTALL = `curl -fsSL "https://core.honest.money/install/node-agent.sh?v=$(date +%s)" -o /tmp/agent.sh && sudo bash /tmp/agent.sh install`;

function dot(color: string) {
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}

function ReportsPage() {
  const { data: reports = [], isLoading } = useQuery(nodeReportsQuery);

  const rows = latestPerNode(reports);
  const stale = (r: NodeReport) => reportState(r) === "down";
  const upgraded = rows.filter((r) => r.has_send_to_many).length;

  return (
    <div>
      <h1 className="font-display text-4xl leading-none sm:text-5xl">Node Reports</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Nodes we control report their own health here every 15 minutes: which release they run,
        whether the token layer is loaded, how many peers they see, how much disk is left, and
        whether they carry the Send To Many upgrade.
      </p>

      <div className="panel mt-6 p-4">
        <div className="label-xs">install the reporter on a node</div>
        <p className="mt-2 text-sm text-muted-foreground">
          Open the box (AWS Console &rarr; Connect &rarr; EC2 Instance Connect) and paste this one
          line. It only reads; it never touches wallets, settings or the chain.
        </p>
        <pre className="mt-3 overflow-x-auto rounded border border-border bg-muted/40 p-3 text-xs">
          {INSTALL}
        </pre>
        <p className="mt-2 text-xs text-muted-foreground">
          To stop a node reporting: <span className="num">sudo bash /tmp/agent.sh uninstall</span>
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-6 text-sm">
        <span>
          <span className="label-xs">reporting</span>{" "}
          <span className="num">{rows.length}</span>
        </span>
        <span>
          <span className="label-xs">on the send-to-many build</span>{" "}
          <span className="num">
            {upgraded} / {rows.length}
          </span>
        </span>
      </div>

      <h2 className="mt-8 font-display text-2xl">Nodes we control</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The four machines baked into the software, plus the Send To Many test box. Click any node for
        its full health page.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {Object.values(KNOWN_NODES).map((k) => {
          const rep = rows.find(
            (r) =>
              (k.ip && r.public_ip === k.ip) ||
              (r.node_name ?? r.hostname ?? r.node_key).toLowerCase() === k.label.toLowerCase(),
          );
          return (
            <div key={k.label} className="panel p-4">
              <div className="flex items-center gap-2">
                {dot(!rep ? "bg-muted" : reportState(rep) === "up" ? "bg-up" : reportState(rep) === "warn" ? "bg-warn" : "bg-down")}
                {rep ? (
                  <Link
                    to="/monitor/node/$key"
                    params={{ key: rep.node_key }}
                    className="underline decoration-dotted underline-offset-4"
                  >
                    {k.label}
                  </Link>
                ) : (
                  <span>{k.label}</span>
                )}
              </div>
              <div className="label-xs mt-1">{k.role}</div>
              <div className="num mt-2 text-xs text-muted-foreground">
                {rep
                  ? `${rep.subversion ?? "?"} · block ${fmtInt(rep.blocks)} · ${fmtInt(rep.connections)} peers · reported ${fmtAgo(rep.reported_at)}`
                  : "not reporting yet — paste the install line above on this box"}
              </div>
            </div>
          );
        })}
      </div>

      {isLoading ? (
        <p className="mt-6 text-sm text-muted-foreground">Loading reports...</p>
      ) : rows.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          No node has reported yet. Paste the line above on a node and it will appear here within a
          minute.
        </p>
      ) : (
        <div className="panel mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                {[
                  "",
                  "node",
                  "chain",
                  "version",
                  "height",
                  "omni",
                  "peers",
                  "bulk send",
                  "disk",
                  "reported",
                ].map((h) => (
                  <th key={h} className="label-xs px-3 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.node_key} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-2">
                    {dot(
                      stale(r) || r.verdict === "fail"
                        ? "bg-down"
                        : r.verdict === "warn"
                          ? "bg-warn"
                          : "bg-up",
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      to="/monitor/node/$key"
                      params={{ key: r.node_key }}
                      className="underline decoration-dotted underline-offset-4"
                    >
                      {r.node_name ?? r.node_key}
                    </Link>
                    <div className="num text-xs text-muted-foreground">
                      {knownNodeFor(r)?.role ?? r.public_ip ?? ""}
                    </div>
                  </td>
                  <td className="num px-3 py-2">{r.asset}</td>
                  <td className="num px-3 py-2">{r.subversion ?? "--"}</td>
                  <td className="num px-3 py-2">{fmtInt(r.blocks)}</td>
                  <td className="num px-3 py-2">
                    {r.omni_block ? fmtInt(r.omni_block) : <span className="text-warn">none</span>}
                  </td>
                  <td className="num px-3 py-2">{fmtInt(r.connections)}</td>
                  <td className="num px-3 py-2">
                    {r.has_send_to_many ? (
                      <span className="text-up">yes</span>
                    ) : (
                      <span className="text-warn">no</span>
                    )}
                  </td>
                  <td
                    className={`num px-3 py-2 ${
                      (r.disk_pct ?? 0) >= 85 ? "text-warn" : ""
                    }`}
                  >
                    {r.disk_pct ? `${r.disk_pct}%` : "--"}
                    {r.disk_free ? ` (${r.disk_free} free)` : ""}
                  </td>
                  <td className="num px-3 py-2 text-muted-foreground">
                    {fmtAgo(r.reported_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="panel mt-6 p-4">
        <div className="label-xs">disk running low on a node?</div>
        <p className="mt-2 text-sm text-muted-foreground">
          This clears old backups, build folders, package caches and rotated logs. It never touches
          the blockchain, wallets or settings, and the node keeps running throughout.
        </p>
        <pre className="mt-3 overflow-x-auto rounded border border-border bg-muted/40 p-3 text-xs">
          {`curl -fsSL "https://core.honest.money/install/disk-cleanup.sh?v=$(date +%s)" -o /tmp/cleanup.sh && bash /tmp/cleanup.sh`}
        </pre>
        <p className="mt-2 text-xs text-muted-foreground">
          That first run only looks. To actually free the space:{" "}
          <span className="num">sudo bash /tmp/cleanup.sh clean</span>
        </p>
      </div>
    </div>
  );
}
