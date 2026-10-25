import { createFileRoute } from "@tanstack/react-router";

import { AdvancedNodes } from "@/components/monitor/AdvancedNodes";
import { AssetTabs } from "@/components/monitor/AssetTabs";
import { GroupSection } from "@/components/monitor/GroupSection";
import { StatCard } from "@/components/monitor/StatCard";
import { useAssetFilter, useMonitor } from "@/components/monitor/useMonitor";
import { KIND_LABELS, fmtAgo, fmtBytes, fmtHashrate, fmtInt } from "@/lib/monitor-types";
import { isAdvancedNodeTarget } from "@/lib/node-reports";

const title = "honest.money Ecosystem Monitor — TXC, ISK & ZCU Network Status";
const description =
  "Live health of the honest.money ecosystem across TXC, ISK and ZCU: nodes, RPC endpoints, mining pools and sites, mempool, explorers and daily reward payouts.";

export const Route = createFileRoute("/monitor/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const [asset, setAsset] = useAssetFilter();
  const { assets, statuses, snapshots, payouts, isLoading } = useMonitor(asset);
  const snapshot = snapshots[0];
  const latestPayout = payouts[0];

  const monitored = statuses.filter((s) => s.target.enabled);
  const up = monitored.filter((s) => s.latest?.ok).length;
  const down = monitored.filter((s) => s.latest && !s.latest.ok);
  const lastCheck = monitored
    .map((s) => s.latest?.checked_at)
    .filter((v): v is string => Boolean(v))
    .sort()
    .reverse()[0];

  const byKind = (kind: string) => statuses.filter((s) => s.target.kind === kind);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl leading-none sm:text-5xl">Ecosystem Status</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Every node, endpoint, pool, site and service we can reach across the honest.money
            ecosystem — polled continuously and recorded so outages leave a trail.
          </p>
          <div className="mt-4">
            <AssetTabs assets={assets} value={asset} onChange={setAsset} />
          </div>
        </div>
        <div className="num text-xs text-muted-foreground">
          last sweep {isLoading ? "loading…" : fmtAgo(lastCheck)}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Targets up"
          value={`${up}/${monitored.length}`}
          sub={down.length > 0 ? `${down.length} down` : "all clear"}
          accent={down.length > 0 ? "down" : "up"}
        />
        <StatCard
          label="Chain height"
          value={fmtInt(snapshot?.height)}
          sub={snapshot?.best_block_hash ? `${snapshot.best_block_hash.slice(0, 16)}…` : "awaiting RPC"}
          accent="primary"
        />
        <StatCard
          label="Mempool"
          value={fmtInt(snapshot?.mempool_tx_count)}
          sub={`${fmtBytes(snapshot?.mempool_bytes)} queued`}
        />
        <StatCard
          label="Network hashrate"
          value={fmtHashrate(snapshot?.network_hashrate)}
          sub={snapshot ? `captured ${fmtAgo(snapshot.captured_at)}` : "awaiting RPC"}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Peers"
          value={fmtInt(snapshot?.connections)}
          sub="reported by primary node"
        />
        <StatCard
          label="Difficulty"
          value={snapshot?.difficulty ? snapshot.difficulty.toPrecision(6) : "--"}
        />
        <StatCard
          label={`Latest ${asset} payout`}
          value={latestPayout ? `${fmtInt(latestPayout.total_txc)} ${asset}` : "--"}
          sub={latestPayout ? `${latestPayout.payout_date} · ${latestPayout.status}` : "no payout recorded"}
          accent="primary"
        />
        <StatCard
          label="Discovered nodes"
          value={fmtInt(statuses.filter((s) => s.target.auto_discovered).length)}
          sub="found via peer gossip"
        />
      </div>

      {down.length > 0 ? (
        <div className="panel mt-6 border-down/50 p-4">
          <div className="label-xs text-down">active incidents</div>
          <ul className="mt-2 grid gap-1">
            {down.map((s) => (
              <li key={s.target.id} className="num text-sm">
                <span className="text-down">DOWN</span> {s.target.name}
                <span className="text-muted-foreground"> — {s.latest?.error ?? "unreachable"}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <GroupSection
        title={KIND_LABELS.rpc}
        statuses={byKind("rpc")}
        emptyHint="No RPC endpoints configured yet."
      />
      <AdvancedNodes />
      <GroupSection
        title={KIND_LABELS.node}
        statuses={byKind("node").filter((s) => !isAdvancedNodeTarget(s.target))}
        emptyHint="No other nodes tracked yet — peer discovery will populate this once an RPC endpoint responds."
      />
      <GroupSection title={KIND_LABELS.mempool} statuses={byKind("mempool")} />
      <GroupSection title={KIND_LABELS.pool} statuses={byKind("pool")} />
      <GroupSection
        title={KIND_LABELS.mining_site}
        statuses={byKind("mining_site")}
        emptyHint="No individual mining sites registered yet."
      />
      <GroupSection title={KIND_LABELS.block_explorer} statuses={byKind("block_explorer")} />
      {byKind("token_explorer").length ? (
        <GroupSection title={KIND_LABELS.token_explorer} statuses={byKind("token_explorer")} />
      ) : null}
      <GroupSection title={KIND_LABELS.payout_service} statuses={byKind("payout_service")} />
      <GroupSection title={KIND_LABELS.ecosystem} statuses={byKind("ecosystem")} />
    </div>
  );
}
