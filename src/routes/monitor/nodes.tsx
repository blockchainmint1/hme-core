import { createFileRoute } from "@tanstack/react-router";

import { AssetTabs } from "@/components/monitor/AssetTabs";
import { GroupSection } from "@/components/monitor/GroupSection";
import { StatCard } from "@/components/monitor/StatCard";
import { useAssetFilter, useMonitor } from "@/components/monitor/useMonitor";
import { fmtInt } from "@/lib/monitor-types";
import { isAdvancedNodeTarget } from "@/lib/node-reports";

const title = "Nodes & RPC Endpoints — TXC, ISK, ZCU";
const description =
  "Uptime, latency, block height and peer counts for every known node and public RPC endpoint across the honest.money ecosystem chains, including nodes found via peer gossip.";

export const Route = createFileRoute("/monitor/nodes")({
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
  component: NodesPage,
});

function NodesPage() {
  const [asset, setAsset] = useAssetFilter();
  const { assets, statuses } = useMonitor(asset);
  const nodes = statuses.filter((s) => s.target.kind === "node" && !isAdvancedNodeTarget(s.target));
  const rpc = statuses.filter((s) => s.target.kind === "rpc");
  const discovered = nodes.filter((s) => s.target.auto_discovered);
  const heights = statuses
    .map((s) => Number((s.latest?.metrics as Record<string, unknown> | undefined)?.["blocks"]))
    .filter((n) => Number.isFinite(n));
  const tip = heights.length > 0 ? Math.max(...heights) : null;
  const laggards = heights.filter((h) => tip !== null && tip - h > 2).length;

  return (
    <div>
      <h1 className="font-display text-4xl leading-none sm:text-5xl">Nodes &amp; RPC</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Consensus reach across the network. Any node more than two blocks behind the tip is flagged
        as lagging.
      </p>
      <div className="mt-4">
        <AssetTabs assets={assets} value={asset} onChange={setAsset} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Known nodes" value={fmtInt(nodes.length)} sub={`${fmtInt(discovered.length)} auto-discovered`} />
        <StatCard label="RPC endpoints" value={fmtInt(rpc.length)} accent="primary" />
        <StatCard label="Consensus tip" value={fmtInt(tip)} />
        <StatCard label="Lagging nodes" value={fmtInt(laggards)} accent={laggards > 0 ? "warn" : "up"} />
      </div>

      <GroupSection title="RPC Endpoints" statuses={rpc} emptyHint="No RPC endpoints configured yet." />
      <GroupSection
        title="Other Nodes"
        description="Nodes marked 'discovered' were reported as peers by a healthy node. They stay paused until verified."
        statuses={nodes}
        emptyHint="No nodes tracked yet."
      />
    </div>
  );
}