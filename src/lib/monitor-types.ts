export type TargetKind =
  | "node"
  | "rpc"
  | "pool"
  | "mining_site"
  | "mempool"
  | "block_explorer"
  | "token_explorer"
  | "payout_service"
  | "ecosystem";

export type CheckMethod = "rpc" | "http_json" | "http_head";

export interface Asset {
  symbol: string;
  name: string;
  tagline: string | null;
  site_url: string | null;
  sort_order: number;
}

export interface MonitorTarget {
  id: string;
  name: string;
  kind: TargetKind;
  url: string;
  asset: string;
  region: string | null;
  operator: string | null;
  method: CheckMethod;
  rpc_method: string | null;
  notes: string | null;
  enabled: boolean;
  auto_discovered: boolean;
}

export interface MonitorCheck {
  id: number;
  target_id: string;
  checked_at: string;
  ok: boolean;
  status_code: number | null;
  latency_ms: number | null;
  error: string | null;
  metrics: Record<string, unknown>;
}

export interface ChainSnapshot {
  id: number;
  asset: string;
  captured_at: string;
  height: number | null;
  best_block_hash: string | null;
  difficulty: number | null;
  network_hashrate: number | null;
  mempool_tx_count: number | null;
  mempool_bytes: number | null;
  connections: number | null;
}

export interface DailyPayout {
  payout_date: string;
  asset: string;
  total_txc: number;
  recipient_count: number;
  tx_count: number;
  status: string;
  source: string | null;
}

export const KIND_LABELS: Record<TargetKind, string> = {
  node: "Other Nodes",
  rpc: "RPC Endpoints",
  pool: "Mining Pool",
  mining_site: "Mining Sites",
  mempool: "Mempool",
  block_explorer: "Block Explorer",
  token_explorer: "Token Explorer",
  payout_service: "Payout Service",
  ecosystem: "Ecosystem Services",
};

export const KIND_ORDER: TargetKind[] = [
  "node",
  "rpc",
  "mempool",
  "pool",
  "mining_site",
  "block_explorer",
  "token_explorer",
  "payout_service",
  "ecosystem",
];

export function fmtInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "--";
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function fmtHashrate(h: number | null | undefined): string {
  if (!h || Number.isNaN(h)) return "--";
  const units = ["H/s", "KH/s", "MH/s", "GH/s", "TH/s", "PH/s", "EH/s"];
  let v = h;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i += 1;
  }
  return `${v.toFixed(2)} ${units[i]}`;
}

export function fmtBytes(b: number | null | undefined): string {
  if (!b || Number.isNaN(b)) return "--";
  const units = ["B", "KB", "MB", "GB"];
  let v = b;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}

export function fmtAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const secs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return `${Math.round(secs)}s ago`;
  if (secs < 3600) return `${Math.round(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.round(secs / 3600)}h ago`;
  return `${Math.round(secs / 86400)}d ago`;
}