import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { fmtAgo, fmtInt } from "@/lib/monitor-types";
import {
  fmtBytes,
  fmtHashrate,
  knownNodeFor,
  nodeReportsQuery,
  reportState,
  type NodeReport,
} from "@/lib/node-reports";

const title = "Node deep health — honest.money core";
const description =
  "Everything a node we control tells us about itself: release, token-layer state, sync, peers, mempool, disk, memory, load and Send To Many readiness, with its own reporting history.";

export const Route = createFileRoute("/monitor/node/$key")({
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
  component: NodeDetailPage,
});

function Row({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/50 py-1.5 last:border-0">
      <span className="label-xs">{label}</span>
      <span className={`num text-right text-sm ${tone ?? ""}`}>{value}</span>
    </div>
  );
}

function Card({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="panel p-4">
      <div className="label-xs mb-2">{heading}</div>
      {children}
    </div>
  );
}

function yesNo(v: boolean | null, goodIsYes = true) {
  if (v === null) return <span className="text-muted-foreground">unknown</span>;
  const good = goodIsYes ? v : !v;
  return <span className={good ? "text-up" : "text-warn"}>{v ? "yes" : "no"}</span>;
}

function NodeDetailPage() {
  const { key } = Route.useParams();
  const { data: reports = [], isLoading } = useQuery(nodeReportsQuery);

  const history = reports.filter((r) => r.node_key === key);
  const r: NodeReport | undefined = history[0];

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading node...</p>;
  }

  if (!r) {
    return (
      <div>
        <h1 className="font-display text-3xl">Node not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No node named <span className="num">{key}</span> has reported yet.
        </p>
        <Link to="/monitor/reports" className="mt-4 inline-block text-sm underline">
          Back to all nodes
        </Link>
      </div>
    );
  }

  const known = knownNodeFor(r);
  const state = reportState(r);
  const tipAge = r.chain_tip_time
    ? Math.round((Date.now() - new Date(r.chain_tip_time).getTime()) / 60000)
    : null;
  const memPct =
    r.mem_total_mb && r.mem_available_mb
      ? Math.round(100 - (r.mem_available_mb / r.mem_total_mb) * 100)
      : null;
  const loadPct = r.load1 && r.cpu_count ? Math.round((r.load1 / r.cpu_count) * 100) : null;
  const upDay = history.filter((h) => Date.now() - new Date(h.reported_at).getTime() < 864e5);
  const uptime24 =
    upDay.length > 0
      ? Math.round((upDay.filter((h) => h.verdict !== "fail").length / upDay.length) * 100)
      : null;

  return (
    <div>
      <Link to="/monitor/reports" className="text-xs text-muted-foreground underline">
        &larr; all nodes
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span
          className={`inline-block h-3 w-3 rounded-full ${
            state === "down" ? "bg-down" : state === "warn" ? "bg-warn" : "bg-up"
          }`}
        />
        <h1 className="font-display text-3xl leading-none sm:text-4xl">
          {r.node_name ?? r.node_key}
        </h1>
        {known ? (
          <span className="rounded border border-border px-2 py-0.5 text-xs">{known.role}</span>
        ) : null}
        <span className="num text-xs text-muted-foreground">{r.asset}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Last reported {fmtAgo(r.reported_at)} &middot; {history.length} reports on file
        {uptime24 !== null ? ` · ${uptime24}% healthy over 24h` : ""}
      </p>

      {r.verdict !== "ok" ? (
        <div className="panel mt-4 border-warn/40 p-4">
          <div className="label-xs">needs attention</div>
          <p className="mt-1 text-sm">
            {r.failures ?? 0} failing check{(r.failures ?? 0) === 1 ? "" : "s"} and{" "}
            {r.warnings ?? 0} warning{(r.warnings ?? 0) === 1 ? "" : "s"} on the last report.
          </p>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card heading="identity">
          <Row label="hostname" value={r.hostname ?? "--"} />
          <Row label="public ip" value={r.public_ip ?? "--"} />
          <Row label="listening port" value={r.listen_port ?? "--"} />
          <Row
            label="hardcoded seed"
            value={known?.hardcoded ? <span className="text-up">yes</span> : "no"}
          />
          <Row label="machine uptime" value={r.uptime ?? "--"} />
        </Card>

        <Card heading="software">
          <Row label="version" value={r.subversion ?? "--"} />
          <Row label="built" value={r.build_date ?? "--"} />
          <Row label="service" value={r.service_state ?? "--"} />
          <Row label="program" value={r.binary_path ?? "--"} />
          <Row label="settings file" value={r.conf_path ?? "--"} />
          <Row label="data folder" value={r.datadir ?? "--"} />
          <Row label="reporter version" value={r.agent_version ?? "1"} />
        </Card>

        <Card heading="chain">
          <Row label="block height" value={fmtInt(r.blocks)} />
          <Row label="headers seen" value={fmtInt(r.headers)} />
          <Row
            label="blocks behind"
            value={r.sync_lag ?? "--"}
            tone={(r.sync_lag ?? 0) > 3 ? "text-warn" : ""}
          />
          <Row
            label="tip age"
            value={tipAge === null ? "--" : `${tipAge} min`}
            tone={tipAge !== null && tipAge > 60 ? "text-warn" : ""}
          />
          <Row
            label="verified"
            value={
              r.verification_progress === null
                ? "--"
                : `${(r.verification_progress * 100).toFixed(2)}%`
            }
          />
          <Row label="difficulty" value={fmtInt(r.difficulty)} />
          <Row label="network hashrate" value={fmtHashrate(r.network_hashrate)} />
          <Row label="chain on disk" value={fmtBytes(r.size_on_disk)} />
          <Row label="pruned" value={yesNo(r.pruned, false)} />
          <Row label="full tx index" value={yesNo(r.txindex)} />
        </Card>

        <Card heading="token layer (omni)">
          <Row
            label="omni version"
            value={r.omni_version ?? <span className="text-warn">not loaded</span>}
          />
          <Row label="omni block" value={fmtInt(r.omni_block)} />
          <Row
            label="token balances in step"
            value={
              r.omni_block && r.blocks && Math.abs(r.blocks - r.omni_block) <= 2 ? (
                <span className="text-up">yes</span>
              ) : (
                <span className="text-warn">behind</span>
              )
            }
          />
          <Row
            label="consensus fingerprint"
            value={
              r.omni_consensus_hash ? (
                <span title={r.omni_consensus_hash}>{r.omni_consensus_hash.slice(0, 16)}...</span>
              ) : (
                "--"
              )
            }
          />
          <Row label="carries Send To Many" value={yesNo(r.has_send_to_many)} />
          <Row
            label="bulk sends switched on"
            value={
              r.feature19_active ? (
                <span className="text-up">active</span>
              ) : (
                <span className="text-muted-foreground">not yet</span>
              )
            }
          />
        </Card>

        <Card heading="network">
          <Row
            label="peers"
            value={fmtInt(r.connections)}
            tone={(r.connections ?? 0) < 3 ? "text-warn" : ""}
          />
          <Row label="incoming" value={fmtInt(r.peers_in)} />
          <Row label="outgoing" value={fmtInt(r.peers_out)} />
          <Row label="banned peers" value={fmtInt(r.banned_count)} />
          <Row label="waiting transactions" value={fmtInt(r.mempool_tx_count)} />
          <Row label="waiting size" value={fmtBytes(r.mempool_bytes)} />
        </Card>

        <Card heading="machine">
          <Row
            label="disk used"
            value={r.disk_pct === null ? "--" : `${r.disk_pct}%`}
            tone={(r.disk_pct ?? 0) >= 85 ? "text-warn" : ""}
          />
          <Row label="disk free" value={r.disk_free ?? "--"} />
          <Row
            label="memory used"
            value={memPct === null ? "--" : `${memPct}%`}
            tone={(memPct ?? 0) >= 90 ? "text-warn" : ""}
          />
          <Row
            label="memory free"
            value={r.mem_available_mb === null ? "--" : `${fmtInt(r.mem_available_mb)} MB`}
          />
          <Row
            label="swap used"
            value={r.swap_used_mb === null ? "--" : `${fmtInt(r.swap_used_mb)} MB`}
          />
          <Row label="cpus" value={fmtInt(r.cpu_count)} />
          <Row
            label="load (1 / 5 / 15 min)"
            value={`${r.load1 ?? "--"} / ${r.load5 ?? "--"} / ${r.load15 ?? "--"}`}
            tone={(loadPct ?? 0) >= 100 ? "text-warn" : ""}
          />
          <Row
            label="log errors (last 2000 lines)"
            value={fmtInt(r.log_errors)}
            tone={(r.log_errors ?? 0) > 0 ? "text-warn" : ""}
          />
        </Card>
      </div>

      <div className="panel mt-6 overflow-x-auto">
        <div className="label-xs p-3">reporting history</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              {["when", "verdict", "height", "omni", "peers", "mempool", "disk", "load"].map((h) => (
                <th key={h} className="label-xs px-3 py-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.slice(0, 40).map((h) => (
              <tr key={h.id} className="border-b border-border/60 last:border-0">
                <td className="num px-3 py-1.5 text-muted-foreground">{fmtAgo(h.reported_at)}</td>
                <td className="px-3 py-1.5">
                  <span
                    className={
                      h.verdict === "fail"
                        ? "text-down"
                        : h.verdict === "warn"
                          ? "text-warn"
                          : "text-up"
                    }
                  >
                    {h.verdict ?? "--"}
                  </span>
                </td>
                <td className="num px-3 py-1.5">{fmtInt(h.blocks)}</td>
                <td className="num px-3 py-1.5">{fmtInt(h.omni_block)}</td>
                <td className="num px-3 py-1.5">{fmtInt(h.connections)}</td>
                <td className="num px-3 py-1.5">{fmtInt(h.mempool_tx_count)}</td>
                <td className="num px-3 py-1.5">{h.disk_pct === null ? "--" : `${h.disk_pct}%`}</td>
                <td className="num px-3 py-1.5">{h.load1 ?? "--"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel mt-6 p-4">
        <div className="label-xs">refresh this node's detail now</div>
        <p className="mt-2 text-sm text-muted-foreground">
          Open the box (AWS Console &rarr; Connect &rarr; EC2 Instance Connect) and paste this. It
          re-installs the latest reporter, which collects the deeper detail shown above.
        </p>
        <pre className="mt-3 overflow-x-auto rounded border border-border bg-muted/40 p-3 text-xs">
          {`curl -fsSL "https://core.honest.money/install/node-agent.sh?v=$(date +%s)" -o /tmp/agent.sh && sudo bash /tmp/agent.sh install`}
        </pre>
      </div>
    </div>
  );
}
