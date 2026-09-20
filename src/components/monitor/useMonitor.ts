import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  assetsQuery,
  buildStatuses,
  chainSnapshotsQuery,
  payoutsQuery,
  recentChecksQuery,
  targetsQuery,
} from "@/lib/monitor-queries";

export function useMonitor(asset?: string) {
  const targets = useQuery(targetsQuery);
  const checks = useQuery(recentChecksQuery);
  const chain = useQuery(chainSnapshotsQuery);
  const payouts = useQuery(payoutsQuery);
  const assets = useQuery(assetsQuery);

  const all = buildStatuses(targets.data ?? [], checks.data ?? []);
  const matches = (value: string) => !asset || value === asset;

  return {
    assets: assets.data ?? [],
    statuses: all.filter((s) => s.target.kind === "ecosystem" || matches(s.target.asset)),
    snapshots: (chain.data ?? []).filter((s) => matches(s.asset)),
    payouts: (payouts.data ?? []).filter((p) => matches(p.asset)),
    isLoading: targets.isLoading || checks.isLoading,
    error: targets.error ?? checks.error ?? null,
  };
}

/** Asset selector state shared by the monitor pages. */
export function useAssetFilter(initial = "TXC") {
  return useState<string>(initial);
}