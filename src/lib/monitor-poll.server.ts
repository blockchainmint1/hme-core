import type { CheckMethod, MonitorTarget } from "./monitor-types";

export interface ProbeResult {
  ok: boolean;
  status_code: number | null;
  latency_ms: number;
  error: string | null;
  metrics: Record<string, unknown>;
}

const TIMEOUT_MS = 8000;

/**
 * Targets may store `env:TXC_RPC_ADDRESS` instead of a literal URL so the
 * private node address never reaches the browser. Resolved server-side only.
 */
export function resolveUrl(url: string): string {
  if (!url.startsWith("env:")) return url;
  const name = url.slice(4);
  const value = process.env[name];
  if (!value) throw new Error(`missing secret ${name}`);
  return value.startsWith("http") ? value : `http://${value}`;
}

/** Credentials are stored per asset, e.g. TXC_RPC_USER / ISK_RPC_USER. */
function rpcAuthHeader(asset = "TXC"): Record<string, string> {
  const prefix = asset.toUpperCase();
  const user = process.env[`${prefix}_RPC_USER`];
  const pass = process.env[`${prefix}_RPC_PASSWORD`] ?? process.env[`${prefix}_RPC_PASS`];
  if (!user || !pass) return {};
  return { authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}` };
}

async function withTimeout(input: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * ZeroChill (ZCU) is an EVM chain (go-ethereum fork), so it speaks JSON-RPC 2.0
 * with eth_/net_/txpool_/web3_ methods and hex-encoded numbers instead of
 * Bitcoin Core's getblockchaininfo shape.
 */
export function isEvmMethod(method: string | null | undefined): boolean {
  return /^(eth|net|txpool|web3|scrypt)_/.test(method ?? "");
}

export function hexToNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const n = value.startsWith("0x") ? Number.parseInt(value, 16) : Number(value);
  return Number.isFinite(n) ? n : null;
}

export async function rpcCall(
  url: string,
  method: string,
  params: unknown[] = [],
  asset = "TXC",
): Promise<{ result: unknown; status: number }> {
  const evm = isEvmMethod(method);
  const res = await withTimeout(resolveUrl(url), {
    method: "POST",
    headers: { "content-type": "application/json", ...rpcAuthHeader(asset) },
    body: JSON.stringify(
      evm
        ? { jsonrpc: "2.0", id: 1, method, params }
        : { jsonrpc: "1.0", id: "hm-monitor", method, params },
    ),
  });
  const text = await res.text();
  let parsed: { result?: unknown; error?: { message?: string } } | null = null;
  try {
    parsed = JSON.parse(text) as { result?: unknown; error?: { message?: string } };
  } catch {
    throw new Error(`non-JSON response (${res.status})`);
  }
  if (parsed?.error) throw new Error(parsed.error.message ?? "rpc error");
  return { result: parsed?.result ?? null, status: res.status };
}

function pickMetrics(kind: string, result: unknown): Record<string, unknown> {
  if (result === null || typeof result !== "object") return { value: result };
  const r = result as Record<string, unknown>;
  const keep = [
    "blocks",
    "headers",
    "bestblockhash",
    "difficulty",
    "verificationprogress",
    "chain",
    "size",
    "bytes",
    "mempoolminfee",
    "connections",
    "version",
    "subversion",
    "protocolversion",
    "hashrate",
    "networkhashps",
    "workers",
    "miners",
    "hashps",
    "pooledtx",
    "maxmempool",
    "usage",
    "mempoolsize",
  ];
  const out: Record<string, unknown> = {};
  for (const k of keep) if (k in r) out[k] = r[k];
  return Object.keys(out).length > 0 ? out : (r as Record<string, unknown>);
}

export async function probeTarget(target: MonitorTarget): Promise<ProbeResult> {
  return probeTargetInner(target);
}

/**
 * TEXITcoin's node exposes no mining RPCs, so derive network hashrate from
 * observed block spacing: hashrate = difficulty * 2^32 / seconds_per_block.
 */
export async function estimateChainStats(
  url: string,
  height: number | null,
  difficulty: number | null,
  asset = "TXC",
): Promise<Record<string, unknown> | null> {
  if (height === null || difficulty === null || height < 120) return null;
  const span = 60;
  const [tipHash, pastHash] = await Promise.all([
    rpcCall(url, "getblockhash", [height], asset),
    rpcCall(url, "getblockhash", [height - span], asset),
  ]);
  const [tip, past] = await Promise.all([
    rpcCall(url, "getblock", [tipHash.result], asset),
    rpcCall(url, "getblock", [pastHash.result], asset),
  ]);
  const tipTime = toNumber((tip.result as Record<string, unknown> | null)?.["time"]);
  const pastTime = toNumber((past.result as Record<string, unknown> | null)?.["time"]);
  if (tipTime === null || pastTime === null || tipTime <= pastTime) return null;
  const secondsPerBlock = (tipTime - pastTime) / span;
  return {
    networkhashps: (difficulty * 2 ** 32) / secondsPerBlock,
    seconds_per_block: Math.round(secondsPerBlock),
    tip_time: tipTime,
  };
}

/**
 * EVM probe for ZCU: chain id (must be 90031273), tip height + hash, peer count,
 * txpool depth and gas price. Any single call failing is recorded, not fatal.
 */
async function probeEvm(
  target: MonitorTarget,
  asset: string,
  started: number,
): Promise<ProbeResult> {
  const call = (m: string, p: unknown[] = []) => rpcCall(target.url, m, p, asset);
  const tip = await call("eth_getBlockByNumber", ["latest", false]);
  const block = (tip.result ?? {}) as Record<string, unknown>;
  const metrics: Record<string, unknown> = {
    blocks: hexToNumber(block["number"]),
    bestblockhash: typeof block["hash"] === "string" ? block["hash"] : null,
    difficulty: hexToNumber(block["difficulty"]),
    gas_used: hexToNumber(block["gasUsed"]),
    gas_limit: hexToNumber(block["gasLimit"]),
    tip_time: hexToNumber(block["timestamp"]),
  };

  const [chainId, peers, pool, gas, syncing] = await Promise.allSettled([
    call("eth_chainId"),
    call("net_peerCount"),
    call("txpool_status"),
    call("eth_gasPrice"),
    call("eth_syncing"),
  ]);
  if (chainId.status === "fulfilled") metrics["chain_id"] = hexToNumber(chainId.value.result);
  if (peers.status === "fulfilled") metrics["connections"] = hexToNumber(peers.value.result);
  if (gas.status === "fulfilled") metrics["gas_price"] = hexToNumber(gas.value.result);
  if (syncing.status === "fulfilled") metrics["syncing"] = syncing.value.result !== false;
  if (pool.status === "fulfilled") {
    const status = (pool.value.result ?? {}) as Record<string, unknown>;
    const pending = hexToNumber(status["pending"]);
    const queued = hexToNumber(status["queued"]);
    if (pending !== null) metrics["pending"] = pending;
    if (queued !== null) metrics["queued"] = queued;
    if (pending !== null || queued !== null) metrics["size"] = (pending ?? 0) + (queued ?? 0);
  }

  // Derive network hashrate from observed block spacing, same as the PoW chains.
  const height = metrics["blocks"];
  const difficulty = metrics["difficulty"];
  if (typeof height === "number" && typeof difficulty === "number" && height > 60) {
    const past = await Promise.allSettled([
      call("eth_getBlockByNumber", [`0x${(height - 60).toString(16)}`, false]),
    ]);
    if (past[0].status === "fulfilled") {
      const pb = (past[0].value.result ?? {}) as Record<string, unknown>;
      const pastTime = hexToNumber(pb["timestamp"]);
      const tipTime = metrics["tip_time"];
      if (pastTime !== null && typeof tipTime === "number" && tipTime > pastTime) {
        const secondsPerBlock = (tipTime - pastTime) / 60;
        metrics["seconds_per_block"] = Math.round(secondsPerBlock);
        metrics["networkhashps"] = difficulty / secondsPerBlock;
      }
    }
  }

  return {
    ok: metrics["blocks"] !== null,
    status_code: tip.status,
    latency_ms: Date.now() - started,
    error: metrics["blocks"] === null ? "no block height returned" : null,
    metrics,
  };
}

async function probeTargetInner(target: MonitorTarget): Promise<ProbeResult> {
  const started = Date.now();
  const method: CheckMethod = target.method;
  try {
    if (method === "rpc") {
      const rpcMethod = target.rpc_method ?? "getblockchaininfo";
      const asset = target.asset ?? "TXC";
      if (isEvmMethod(rpcMethod)) return await probeEvm(target, asset, started);
      const { result, status } = await rpcCall(target.url, rpcMethod, [], asset);
      const metrics = pickMetrics(target.kind, result);
      // Chain RPCs: fold in hashrate + connection count for the snapshot.
      if (target.kind === "rpc" || target.kind === "node") {
        const [conns, chainStats] = await Promise.allSettled([
          rpcCall(target.url, "getconnectioncount", [], asset),
          estimateChainStats(
            target.url,
            toNumber(metrics["blocks"]),
            toNumber(metrics["difficulty"]),
            asset,
          ),
        ]);
        if (conns.status === "fulfilled") metrics["connections"] = conns.value.result;
        if (chainStats.status === "fulfilled" && chainStats.value) {
          Object.assign(metrics, chainStats.value);
        }
      }
      return {
        ok: true,
        status_code: status,
        latency_ms: Date.now() - started,
        error: null,
        metrics,
      };
    }

    if (method === "http_json") {
      const res = await withTimeout(resolveUrl(target.url), {
        method: "GET",
        headers: { accept: "application/json" },
      });
      const text = await res.text();
      let metrics: Record<string, unknown> = {};
      try {
        const json: unknown = JSON.parse(text);
        metrics = pickMetrics(target.kind, json);
      } catch {
        metrics = { note: "non-JSON body" };
      }
      return {
        ok: res.ok,
        status_code: res.status,
        latency_ms: Date.now() - started,
        error: res.ok ? null : `HTTP ${res.status}`,
        metrics,
      };
    }

    let res = await withTimeout(resolveUrl(target.url), { method: "HEAD" });
    if (res.status === 405 || res.status === 501) {
      res = await withTimeout(resolveUrl(target.url), { method: "GET" });
    }
    return {
      ok: res.ok,
      status_code: res.status,
      latency_ms: Date.now() - started,
      error: res.ok ? null : `HTTP ${res.status}`,
      metrics: {},
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status_code: null,
      latency_ms: Date.now() - started,
      error: message.slice(0, 400),
      metrics: {},
    };
  }
}

/** Ask an RPC endpoint for its peers and return any new host:port candidates. */
export async function discoverPeers(url: string, asset = "TXC"): Promise<string[]> {
  try {
    const { result } = await rpcCall(url, "getpeerinfo", [], asset);
    if (!Array.isArray(result)) return [];
    return result
      .map((peer) => {
        const p = peer as Record<string, unknown>;
        return typeof p["addr"] === "string" ? p["addr"] : null;
      })
      .filter((addr): addr is string => Boolean(addr));
  } catch {
    return [];
  }
}

export function toNumber(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  return Number.isFinite(n) ? n : null;
}