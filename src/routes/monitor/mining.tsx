import { createFileRoute } from "@tanstack/react-router";

import { AssetTabs } from "@/components/monitor/AssetTabs";
import { GroupSection } from "@/components/monitor/GroupSection";
import { StatCard } from "@/components/monitor/StatCard";
import { useAssetFilter, useMonitor } from "@/components/monitor/useMonitor";
import { fmtHashrate, fmtInt } from "@/lib/monitor-types";

const title = "Mining Pools & Sites — honest.money Ecosystem Monitor";
const description =
  "Health of every mining pool and individual mining site across TXC, ISK and ZCU: reachability, latency, reported workers and network hashrate context.";

export const Route = createFileRoute("/monitor/mining")({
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
  component: MiningPage,
});

function MiningPage() {
  const [asset, setAsset] = useAssetFilter();
  const { assets, statuses, snapshots } = useMonitor(asset);
  const pool = statuses.filter((s) => s.target.kind === "pool");
  const sites = statuses.filter((s) => s.target.kind === "mining_site");
  const snapshot = snapshots[0];
  const sitesUp = sites.filter((s) => s.latest?.ok).length;

  const workers = statuses.reduce((sum, s) => {
    const w = Number((s.latest?.metrics as Record<string, unknown> | undefined)?.["workers"]);
    return Number.isFinite(w) ? sum + w : sum;
  }, 0);

  return (
    <div>
      <h1 className="font-display text-4xl leading-none sm:text-5xl">Mining</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Pool reachability plus site-by-site status. Sites that stop answering are the first signal of
        a hashrate drop.
      </p>
      <div className="mt-4">
        <AssetTabs assets={assets} value={asset} onChange={setAsset} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Network hashrate" value={fmtHashrate(snapshot?.network_hashrate)} accent="primary" />
        <StatCard label="Pool endpoints up" value={`${pool.filter((s) => s.latest?.ok).length}/${pool.length}`} />
        <StatCard label="Mining sites up" value={`${sitesUp}/${sites.length}`} accent={sitesUp < sites.length ? "down" : "up"} />
        <StatCard label="Reported workers" value={fmtInt(workers)} sub="from pool APIs that expose it" />
      </div>

      <GroupSection title="Mining Pool" statuses={pool} />
      <GroupSection
        title="Mining Sites"
        description="Each physical or hosted mining site tracked as its own target."
        statuses={sites}
        emptyHint="No mining sites registered yet — send me the site endpoints and I'll add each one."
      />
    </div>
  );
}