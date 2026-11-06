// Node report credential enrollment.
//
// Per project policy, node reporting requires an enabled per-node credential
// hash bound to node_key and asset; machines are explicitly enrolled, never
// silently trusted. The raw token lives only in a server-only secret and on
// the node itself, so enrollment is proof-of-possession: the caller presents
// the token and we compare its SHA-256 against the secret's fingerprint.
import { createHash, timingSafeEqual } from "node:crypto";

export type ReportAsset = "TXC" | "ISK" | "ZCU";

// node_key -> server-only secret that holds that node's reporting token.
// Add one entry per explicitly enrolled machine; nothing else may enroll.
const NODE_REPORT_SECRET_ENV: Record<string, { env: string; asset: ReportAsset }> = {
  "isk-node1-new": { env: "ISK_NEW_NODE1_REPORT_TOKEN", asset: "ISK" },
  "isk-node2-new": { env: "ISK_NEW_NODE2_REPORT_TOKEN", asset: "ISK" },
  "node-isk": { env: "ISK_DO_REPORT_TOKEN", asset: "ISK" },
  "isk-mempool-api": { env: "ISK_MEMPOOL_REPORT_TOKEN", asset: "ISK" },
  // TXC node2 keeps its pre-lockdown node_key so its report history continues.
  "ip-172-31-29-202": { env: "TXC_NODE2_REPORT_TOKEN", asset: "TXC" },
  "ip-172-31-36-2": { env: "TXC_NODE1_REPORT_TOKEN", asset: "TXC" },
  "ip-172-31-33-148": { env: "TXC_NODE01_REPORT_TOKEN", asset: "TXC" },
  "node-txc.honest.money": { env: "TXC_NODE_TXC_REPORT_TOKEN", asset: "TXC" },
  "ip-172-31-31-107": { env: "TXC_MEMPOOL_REPORT_TOKEN", asset: "TXC" },
  "ip-172-31-83-232": { env: "TXC_POOL_REPORT_TOKEN", asset: "TXC" },
  // Hetzner node3: key is generated on the box and typed into the secret (no paste).
  "node3.texitcoin.org": { env: "TXC_NODE3_REPORT_TOKEN", asset: "TXC" },
};

export function tokenFingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function enrollmentTarget(
  nodeKey: string,
  env: NodeJS.ProcessEnv = process.env,
): { asset: ReportAsset; expected: string } | null {
  const entry = NODE_REPORT_SECRET_ENV[nodeKey];
  if (!entry) return null;
  const value = env[entry.env];
  if (typeof value !== "string" || value.length < 32) return null;
  return { asset: entry.asset, expected: tokenFingerprint(value) };
}

export function missingSecretName(nodeKey: string): string | null {
  return NODE_REPORT_SECRET_ENV[nodeKey]?.env ?? null;
}

export function tokenMatches(token: string, expected: string): boolean {
  const given = Buffer.from(tokenFingerprint(token), "hex");
  const wanted = Buffer.from(expected, "hex");
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

// Soft per-IP throttle so the endpoint cannot be hammered while guessing.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 20;
const attempts = new Map<string, { count: number; resetAt: number }>();

export function tooManyAttempts(ip: string, now = Date.now()): boolean {
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt <= now) return false;
  return entry.count >= MAX_ATTEMPTS;
}

export function recordAttempt(ip: string, now = Date.now()): void {
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
  for (const [key, value] of attempts) {
    if (value.resetAt <= now) attempts.delete(key);
  }
}
