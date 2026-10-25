import { createFileRoute } from "@tanstack/react-router";
import { bearerToken, tokenHash } from "@/lib/request-auth.server";
import { z } from "zod";

const reportPayload = z.object({
  node_key: z.string().min(1).max(120),
  asset: z.enum(["TXC", "ISK", "ZCU"]).default("TXC"),
  extra: z.record(z.string(), z.unknown()).optional(),
}).catchall(z.union([z.string().max(20000), z.number().finite(), z.boolean(), z.null()]));

const CORS = {
  "content-type": "application/json",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, authorization",
  "access-control-allow-methods": "POST, OPTIONS",
};

function str(v: unknown, max = 400): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length === 0 ? null : s.slice(0, max);
}

function num(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

function int(v: unknown): number | null {
  const n = num(v);
  return n === null || Math.abs(n) > Number.MAX_SAFE_INTEGER ? null : Math.round(n);
}

function bool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === "1" || v === 1) return true;
  if (v === "false" || v === "0" || v === 0) return false;
  return null;
}

function unixTime(v: unknown): string | null {
  const n = num(v);
  if (n !== null && n > 1_000_000_000 && n <= 253402300799) return new Date(n * 1000).toISOString();
  const s = str(v, 60);
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const Route = createFileRoute("/api/public/hooks/node-report")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const token = bearerToken(request);
        if (!token) return Response.json({ error: "Node reporting credential required" }, { status: 401, headers: CORS });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: credential, error: credentialError } = await supabaseAdmin
          .from("node_report_credentials").select("node_key, asset").eq("token_sha256", tokenHash(token)).eq("enabled", true).maybeSingle();
        if (credentialError || !credential) return Response.json({ error: "Invalid node reporting credential" }, { status: 401, headers: CORS });
        let body: Record<string, unknown>;
        try {
          const raw = await request.text();
          if (raw.length > 32768) return Response.json({ error: "Report too large" }, { status: 413, headers: CORS });
          const parsed: unknown = JSON.parse(raw);
          const validated = reportPayload.safeParse(parsed);
          if (!validated.success) throw new Error("Invalid report");
          body = validated.data;
        } catch {
          return new Response(JSON.stringify({ error: "invalid json" }), {
            status: 400,
            headers: CORS,
          });
        }

        const nodeKey = credential.node_key;
        if (!nodeKey) {
          return new Response(JSON.stringify({ error: "node_key required" }), {
            status: 400,
            headers: CORS,
          });
        }

        const asset = credential.asset;
        if (body["node_key"] !== nodeKey || (str(body["asset"], 8) ?? "TXC").toUpperCase() !== asset) {
          return Response.json({ error: "Credential does not authorize this node" }, { status: 403, headers: CORS });
        }
        if (!["TXC", "ISK", "ZCU"].includes(asset)) {
          return new Response(JSON.stringify({ error: "unknown asset" }), {
            status: 400,
            headers: CORS,
          });
        }

        const { error } = await supabaseAdmin.from("node_reports").insert({
          node_key: nodeKey,
          node_name: str(body["node_name"], 160),
          asset,
          hostname: str(body["hostname"], 160),
          public_ip: str(body["public_ip"], 60),
          subversion: str(body["subversion"], 160),
          omni_version: str(body["omni_version"], 60),
          blocks: int(body["blocks"]),
          headers: int(body["headers"]),
          connections: int(body["connections"]),
          omni_block: int(body["omni_block"]),
          has_send_to_many: bool(body["has_send_to_many"]),
          feature19_active: bool(body["feature19_active"]),
          disk_pct: int(body["disk_pct"]),
          disk_free: str(body["disk_free"], 40),
          mem_available_mb: int(body["mem_available_mb"]),
          uptime: str(body["uptime"], 80),
          load1: num(body["load1"]),
          verdict: str(body["verdict"], 40),
          failures: int(body["failures"]),
          warnings: int(body["warnings"]),
          raw: str(body["raw"], 20000),
          // deeper health (agent v2)
          difficulty: num(body["difficulty"]),
          network_hashrate: num(body["network_hashrate"]),
          mempool_tx_count: int(body["mempool_tx_count"]),
          mempool_bytes: int(body["mempool_bytes"]),
          verification_progress: num(body["verification_progress"]),
          chain_tip_time: unixTime(body["chain_tip_unix"] ?? body["chain_tip_time"]),
          sync_lag: int(body["sync_lag"]),
          size_on_disk: int(body["size_on_disk"]),
          pruned: bool(body["pruned"]),
          txindex: bool(body["txindex"]),
          omni_consensus_hash: str(body["omni_consensus_hash"], 80),
          peers_in: int(body["peers_in"]),
          peers_out: int(body["peers_out"]),
          banned_count: int(body["banned_count"]),
          cpu_count: int(body["cpu_count"]),
          mem_total_mb: int(body["mem_total_mb"]),
          swap_used_mb: int(body["swap_used_mb"]),
          load5: num(body["load5"]),
          load15: num(body["load15"]),
          datadir: str(body["datadir"], 200),
          conf_path: str(body["conf_path"], 200),
          binary_path: str(body["binary_path"], 200),
          build_date: str(body["build_date"], 40),
          service_state: str(body["service_state"], 40),
          log_errors: int(body["log_errors"]),
          listen_port: int(body["listen_port"]),
          agent_version: str(body["agent_version"], 20),
          extra:
            body["extra"] && typeof body["extra"] === "object" && !Array.isArray(body["extra"])
              ? JSON.parse(JSON.stringify(body["extra"]))
              : {},
        });

        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: CORS,
          });
        }

        // Keep only the last 30 days of reports.
        const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        await supabaseAdmin.from("node_reports").delete().lt("reported_at", cutoff);

        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: CORS });
      },
    },
  },
});
