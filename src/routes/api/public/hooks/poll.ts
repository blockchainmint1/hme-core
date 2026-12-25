import { createFileRoute } from "@tanstack/react-router";

import { probeTarget, discoverPeers, toNumber, isEvmMethod } from "@/lib/monitor-poll.server";
import type { MonitorTarget } from "@/lib/monitor-types";
import { authorizedPollSlot } from "@/lib/monitor-poll-auth.server";

async function runPoll() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: targets, error } = await supabaseAdmin
    .from("monitor_targets")
    .select("*")
    .eq("enabled", true);
  if (error) throw new Error(error.message);

  const list = (targets ?? []) as unknown as MonitorTarget[];
  const results = await Promise.all(
    list.map(async (target) => ({ target, probe: await probeTarget(target) })),
  );

  if (results.length > 0) {
    await supabaseAdmin.from("monitor_checks").insert(
      results.map(({ target, probe }) => ({
        target_id: target.id,
        ok: probe.ok,
        status_code: probe.status_code,
        latency_ms: probe.latency_ms,
        error: probe.error,
        metrics: probe.metrics as never,
      })),
    );
  }

  // Telegram alerts: one message when a target goes down, one when it recovers.
  try {
    const { decideAlert, formatAlert, sendTelegram, FAILS_TO_ALERT } = await import(
      "@/lib/monitor-alerts.server"
    );
    for (const { target, probe } of results) {
      if ((target as { auto_discovered?: boolean }).auto_discovered) continue;
      const { data: hist } = await supabaseAdmin
        .from("monitor_checks")
        .select("ok")
        .eq("target_id", target.id)
        .order("checked_at", { ascending: false })
        .limit(FAILS_TO_ALERT + 1);
      const decision = decideAlert((hist ?? []).map((h) => !!h.ok));
      if (decision) {
        await sendTelegram(
          formatAlert(decision, { name: target.name, asset: target.asset ?? null, url: target.url }, probe.error),
        );
      }
    }
  } catch (err) {
    console.error("Monitor alerts failed:", err);
  }


  // Build one chain snapshot per asset from whichever RPC/mempool probes succeeded.
  const assets = [...new Set(list.map((t) => t.asset ?? "TXC"))];
  for (const asset of assets) {
    const forAsset = results.filter((r) => (r.target.asset ?? "TXC") === asset);
    const chainProbe = forAsset.find(
      (r) => r.probe.ok && (r.target.kind === "rpc" || r.target.kind === "node"),
    );
    const mempoolProbe = forAsset.find((r) => r.probe.ok && r.target.kind === "mempool");
    if (!chainProbe && !mempoolProbe) continue;

    const chain = (chainProbe?.probe.metrics ?? {}) as Record<string, unknown>;
    const mem = (mempoolProbe?.probe.metrics ?? {}) as Record<string, unknown>;
    await supabaseAdmin.from("chain_snapshots").insert({
      asset,
      height: toNumber(chain["blocks"]),
      best_block_hash: typeof chain["bestblockhash"] === "string" ? chain["bestblockhash"] : null,
      difficulty: toNumber(chain["difficulty"]),
      network_hashrate: toNumber(chain["networkhashps"] ?? chain["hashps"]),
      mempool_tx_count: toNumber(mem["size"] ?? mem["pending"] ?? chain["size"]),
      mempool_bytes: toNumber(mem["bytes"]),
      connections: toNumber(chain["connections"]),
      source_target_id: chainProbe?.target.id ?? mempoolProbe?.target.id ?? null,
    });
  }

  // Peer discovery: any peer address a healthy RPC reports that we don't track yet.
  let discovered = 0;
  // EVM (ZCU) peers come from admin_peers, which public RPCs don't expose — skip them.
  const rpcTargets = list.filter(
    (t) => t.method === "rpc" && t.kind !== "mempool" && !isEvmMethod(t.rpc_method),
  );
  const known = new Set(list.map((t) => t.url));
  for (const rpcTarget of rpcTargets) {
    const peers = await discoverPeers(rpcTarget.url, rpcTarget.asset ?? "TXC");
    for (const addr of peers.slice(0, 50)) {
      const url = `http://${addr}`;
      if (known.has(url)) continue;
      known.add(url);
      const { error: insertError } = await supabaseAdmin.from("monitor_targets").insert({
        name: addr,
        kind: "node",
        url,
        asset: rpcTarget.asset ?? "TXC",
        method: "rpc",
        rpc_method: "getblockchaininfo",
        enabled: false,
        auto_discovered: true,
        notes: `Discovered via peers of ${rpcTarget.name}`,
      });
      if (!insertError) discovered += 1;
    }
  }

  // Trim history so the dashboard stays fast.
  await supabaseAdmin
    .from("monitor_checks")
    .delete()
    .lt("checked_at", new Date(Date.now() - 7 * 86400_000).toISOString());

  return {
    checked: results.length,
    up: results.filter((r) => r.probe.ok).length,
    discovered,
    at: new Date().toISOString(),
  };
}

export const Route = createFileRoute("/api/public/hooks/poll")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const slot = authorizedPollSlot(request, {
          signingKey: process.env['MONITOR_POLL_SIGNING_KEY'] ?? "",
          secret: process.env['MONITOR_POLL_SECRET'] ?? "",
        });
        if (slot === null) return Response.json({ error: "Unauthorized" }, { status: 401 });
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: claimed, error } = await supabaseAdmin.rpc("claim_monitor_poll", {
            p_slot: slot,
          });
          if (error) throw new Error(error.message);
          if (!claimed) return Response.json({ ok: true, skipped: "Already checked this interval" });
          return Response.json(await runPoll());
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return Response.json({ error: message }, { status: 500 });
        }
      },
      GET: () => Response.json({ error: "Use an authorized POST callback" }, { status: 405, headers: { Allow: "POST" } }),
    },
  },
});