import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Asset, ChainSnapshot, DailyPayout, MonitorCheck, MonitorTarget } from "./monitor-types";

export const assetsQuery = queryOptions({
  queryKey: ["monitor", "assets"],
  queryFn: async (): Promise<Asset[]> => {
    const { data, error } = await supabase
      .from("assets")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as Asset[];
  },
});

export const targetsQuery = queryOptions({
  queryKey: ["monitor", "targets"],
  refetchInterval: 60_000,
  queryFn: async (): Promise<MonitorTarget[]> => {
    const { data, error } = await supabase
      .from("monitor_targets")
      .select("*")
      .order("kind", { ascending: true })
      .order("name", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as MonitorTarget[];
  },
});

export const recentChecksQuery = queryOptions({
  queryKey: ["monitor", "checks"],
  refetchInterval: 30_000,
  queryFn: async (): Promise<MonitorCheck[]> => {
    const { data, error } = await supabase
      .from("monitor_checks")
      .select("*")
      .order("checked_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as MonitorCheck[];
  },
});

export const chainSnapshotsQuery = queryOptions({
  queryKey: ["monitor", "chain"],
  refetchInterval: 30_000,
  queryFn: async (): Promise<ChainSnapshot[]> => {
    const { data, error } = await supabase
      .from("chain_snapshots")
      .select("*")
      .order("captured_at", { ascending: false })
      .limit(288);
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as ChainSnapshot[];
  },
});

export const payoutsQuery = queryOptions({
  queryKey: ["monitor", "payouts"],
  refetchInterval: 300_000,
  queryFn: async (): Promise<DailyPayout[]> => {
    const { data, error } = await supabase
      .from("daily_payouts")
      .select("*")
      .order("payout_date", { ascending: false })
      .limit(90);
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as DailyPayout[];
  },
});

export interface TargetStatus {
  target: MonitorTarget;
  latest: MonitorCheck | null;
  history: MonitorCheck[];
  uptimePct: number | null;
  avgLatency: number | null;
}

export function buildStatuses(targets: MonitorTarget[], checks: MonitorCheck[]): TargetStatus[] {
  const byTarget = new Map<string, MonitorCheck[]>();
  for (const check of checks) {
    const list = byTarget.get(check.target_id) ?? [];
    list.push(check);
    byTarget.set(check.target_id, list);
  }
  return targets.map((target) => {
    const history = byTarget.get(target.id) ?? [];
    const withLatency = history.filter((h) => h.latency_ms !== null);
    return {
      target,
      latest: history[0] ?? null,
      history,
      uptimePct:
        history.length > 0 ? (history.filter((h) => h.ok).length / history.length) * 100 : null,
      avgLatency:
        withLatency.length > 0
          ? withLatency.reduce((sum, h) => sum + (h.latency_ms ?? 0), 0) / withLatency.length
          : null,
    };
  });
}