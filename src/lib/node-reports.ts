import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export interface NodeReport {
  id: number;
  node_key: string;
  node_name: string | null;
  asset: string;
  hostname: string | null;
  public_ip: string | null;
  subversion: string | null;
  omni_version: string | null;
  blocks: number | null;
  headers: number | null;
  connections: number | null;
  omni_block: number | null;
  has_send_to_many: boolean | null;
  feature19_active: boolean | null;
  disk_pct: number | null;
  disk_free: string | null;
  mem_available_mb: number | null;
  uptime: string | null;
  load1: number | null;
  verdict: string | null;
  failures: number | null;
  warnings: number | null;
  reported_at: string;
  // deeper health (agent v2)
  difficulty: number | null;
  network_hashrate: number | null;
  mempool_tx_count: number | null;
  mempool_bytes: number | null;
  verification_progress: number | null;
  chain_tip_time: string | null;
  sync_lag: number | null;
  size_on_disk: number | null;
  pruned: boolean | null;
  txindex: boolean | null;
  omni_consensus_hash: string | null;
  peers_in: number | null;
  peers_out: number | null;
  banned_count: number | null;
  cpu_count: number | null;
  mem_total_mb: number | null;
  swap_used_mb: number | null;
  load5: number | null;
  load15: number | null;
  datadir: string | null;
  conf_path: string | null;
  binary_path: string | null;
  build_date: string | null;
  service_state: string | null;
  log_errors: number | null;
  listen_port: number | null;
  agent_version: string | null;
  extra: Record<string, unknown> | null;
}

export const nodeReportsQuery = queryOptions({
  queryKey: ["monitor", "node-reports"],
  refetchInterval: 60_000,
  queryFn: async (): Promise<NodeReport[]> => {
    const { data, error } = await supabase
      .from("node_reports")
      .select("*")
      .order("reported_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as NodeReport[];
  },
});

/** Machines we own and treat as core infrastructure. */
export const KNOWN_NODES: Record<
  string,
  { label: string; role: string; ip?: string; hardcoded?: boolean; aliases?: string[] }
> = {
  "node1.texitcoin.org": {
    label: "node1.texitcoin.org",
    role: "Hardcoded seed",
    ip: "34.197.46.139",
    hardcoded: true,
  },
  "node2.texitcoin.org": {
    label: "node2.texitcoin.org",
    role: "Hardcoded seed",
    ip: "52.72.210.251",
    hardcoded: true,
  },
  "node3.texitcoin.org": {
    label: "node3.texitcoin.org",
    role: "Hardcoded seed (Helsinki)",
    ip: "62.238.37.66",
    hardcoded: true,
    aliases: ["node3", "2a01:4f9:c015:abad::1"],
  },
  "node-txc.honest.money": {
    label: "node-txc.honest.money",
    role: "Hardcoded seed / main RPC",
    ip: "157.230.248.194",
    hardcoded: true,
  },
  "node-mempool.texitcoin.org": {
    label: "node-mempool.texitcoin.org",
    role: "Mempool viewer / full node",
    ip: "98.85.45.100",
    aliases: ["node-mempool", "ip-172-31-31-107", "185.158.133.1"],
  },
  "node1-pionex.texitcoin.org": {
    label: "node1-pionex.texitcoin.org",
    role: "Pionex exchange node / full node",
    ip: "184.73.142.155",
    aliases: ["txc-node-01", "54.159.190.116"],
  },
  "node-omni.texitcoin.org": {
    label: "node-omni.texitcoin.org",
    role: "Send To Many test box / build box",
    ip: "52.55.22.141",
    aliases: ["node-omni", "ip-172-31-20-42"],
  },
  "stratum.pool.texitcoin.org": {
    label: "stratum.pool.texitcoin.org",
    role: "Mining pool (yiimp) / full node",
    ip: "100.51.160.163",
    aliases: ["node-pool", "pool.texitcoin.org"],
  },
};

/** Every identifier our advanced nodes answer as — used to keep them out of the public node lists. */
const ADVANCED_NODE_IDS = new Set(
  Object.values(KNOWN_NODES).flatMap((k) =>
    [k.label, k.ip, ...(k.aliases ?? [])]
      .filter((v): v is string => typeof v === "string" && v.length > 0)
      .map((v) => v.toLowerCase()),
  ),
);

/** True when a monitored target is one of our own machines (already shown under Advanced Nodes). */
export function isAdvancedNodeTarget(t: { name: string; url: string }): boolean {
  const hay = `${t.name} ${t.url}`.toLowerCase();
  for (const id of ADVANCED_NODE_IDS) {
    if (hay.includes(id)) return true;
  }
  return false;
}

/** True when a report clearly belongs to a known node (ip, hostname, moniker or alias). */
export function matchesKnownNode(
  k: (typeof KNOWN_NODES)[string],
  r: NodeReport | undefined,
): boolean {
  if (!r) return false;
  const ids = [r.public_ip, r.node_name, r.hostname, r.node_key]
    .filter((v): v is string => typeof v === "string" && v.length > 0)
    .map((v) => v.toLowerCase());
  const wanted = [k.label, k.ip, ...(k.aliases ?? [])]
    .filter((v): v is string => typeof v === "string" && v.length > 0)
    .map((v) => v.toLowerCase());
  return ids.some((id) => wanted.includes(id));
}

export function knownNodeFor(r: NodeReport) {
  return Object.values(KNOWN_NODES).find((k) => matchesKnownNode(k, r));
}

export function reportState(r: NodeReport): "up" | "warn" | "down" {
  const stale = Date.now() - new Date(r.reported_at).getTime() > 45 * 60 * 1000;
  if (stale || r.verdict === "fail") return "down";
  if (r.verdict === "warn") return "warn";
  return "up";
}

export function latestPerNode(reports: NodeReport[]): NodeReport[] {
  const latest = new Map<string, NodeReport>();
  for (const r of reports) if (!latest.has(r.node_key)) latest.set(r.node_key, r);
  return [...latest.values()];
}

export function fmtBytes(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "--";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function fmtHashrate(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "--";
  const units = ["H/s", "KH/s", "MH/s", "GH/s", "TH/s", "PH/s"];
  let v = n;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i += 1;
  }
  return `${v.toFixed(2)} ${units[i]}`;
}
