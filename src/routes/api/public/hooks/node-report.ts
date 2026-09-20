import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "content-type": "application/json",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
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
  return n === null ? null : Math.round(n);
}

function bool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === "1" || v === 1) return true;
  if (v === "false" || v === "0" || v === 0) return false;
  return null;
}

export const Route = createFileRoute("/api/public/hooks/node-report")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        let body: Record<string, unknown>;
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return new Response(JSON.stringify({ error: "invalid json" }), {
            status: 400,
            headers: CORS,
          });
        }

        const nodeKey = str(body["node_key"], 120);
        if (!nodeKey) {
          return new Response(JSON.stringify({ error: "node_key required" }), {
            status: 400,
            headers: CORS,
          });
        }

        const asset = (str(body["asset"], 8) ?? "TXC").toUpperCase();
        if (!["TXC", "ISK", "ZCU"].includes(asset)) {
          return new Response(JSON.stringify({ error: "unknown asset" }), {
            status: 400,
            headers: CORS,
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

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
