import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AssetTabs } from "@/components/monitor/AssetTabs";
import { GroupSection } from "@/components/monitor/GroupSection";
import { StatCard } from "@/components/monitor/StatCard";
import { useAssetFilter, useMonitor } from "@/components/monitor/useMonitor";
import { fmtBytes, fmtHashrate, fmtInt } from "@/lib/monitor-types";

const title = "Chains, Mempools & Explorers — TXC, ISK, ZCU";
const description =
  "Block height progression, mempool depth, difficulty and explorer availability for each honest.money ecosystem chain, including the TEXITcoin Omni layer 2 token explorer.";

export const Route = createFileRoute("/monitor/chain")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: ChainPage,
});

function ChainPage() {
  const [asset, setAsset] = useAssetFilter();
  const { assets, statuses, snapshots } = useMonitor(asset);
  const snapshot = snapshots[0];
  const series = [...snapshots]
    .reverse()
    .map((s) => ({
      t: new Date(s.captured_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      height: s.height ?? null,
      mempool: s.mempool_tx_count ?? 0,
    }));

  const axis = { stroke: "var(--muted-foreground)", fontSize: 11 } as const;

  return (
    <div>
      <h1 className="font-display text-4xl leading-none sm:text-5xl">Chain &amp; Mempool</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Block flow and pending transaction pressure, sampled every poll cycle and kept for seven days.
      </p>
      <div className="mt-4">
        <AssetTabs assets={assets} value={asset} onChange={setAsset} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Height" value={fmtInt(snapshot?.height)} accent="primary" />
        <StatCard label="Mempool tx" value={fmtInt(snapshot?.mempool_tx_count)} sub={fmtBytes(snapshot?.mempool_bytes)} />
        <StatCard label="Difficulty" value={snapshot?.difficulty ? snapshot.difficulty.toPrecision(6) : "--"} />
        <StatCard label="Hashrate" value={fmtHashrate(snapshot?.network_hashrate)} />
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <div className="panel p-4">
          <div className="label-xs">block height</div>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="t" {...axis} tickLine={false} />
                <YAxis domain={["auto", "auto"]} {...axis} tickLine={false} width={70} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="height" stroke="var(--chart-1)" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel p-4">
          <div className="label-xs">mempool depth</div>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="t" {...axis} tickLine={false} />
                <YAxis {...axis} tickLine={false} width={50} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mempool"
                  stroke="var(--chart-2)"
                  fill="var(--chart-2)"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {asset === "ZCU" ? <ZcuFacts /> : null}

      <GroupSection title="Mempool Sources" statuses={statuses.filter((s) => s.target.kind === "mempool")} />
      <GroupSection title="Block Explorer" statuses={statuses.filter((s) => s.target.kind === "block_explorer")} />
      <GroupSection
        title="Token Explorer (Omni layer 2)"
        statuses={statuses.filter((s) => s.target.kind === "token_explorer")}
      />
    </div>
  );
}