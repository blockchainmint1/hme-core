import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { ConfigForm } from "@/components/spinner/ConfigForm";
import { OutputTabs } from "@/components/spinner/OutputTabs";
import { CommonCommands } from "@/components/spinner/CommonCommands";
import { StatStrip } from "@/components/spinner/StatStrip";
import { ChainSelector } from "@/components/spinner/ChainSelector";
import {
  defaultConfig,
  defaultConfigForChain,
  type NodeConfig,
} from "@/lib/spinner/types";
import { getChainSpec, type ChainId } from "@/lib/spinner/chains";
import { generateRpcPassword } from "@/lib/spinner/password";

const TITLE = "Node setup — spin up a TXC, ISK or ZCU full node";
const DESC =
  "Generate a personalised install command, install.sh, systemd unit and node config to bring up a TEXITcoin, Iskander Coin or Zero Chill Units full node on a fresh Ubuntu 22.04 or 24.04 LTS box — with the Honest Money monitor agent wired in.";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
  }),
  component: SetupPage,
});

function SetupPage() {
  const [config, setConfig] = useState<NodeConfig>(defaultConfig);
  const spec = getChainSpec(config.chain);

  // Seed a strong RPC password on mount (client-only — avoids SSR mismatch).
  useEffect(() => {
    setConfig((p) =>
      p.rpcPassword ? p : { ...p, rpcPassword: generateRpcPassword(32) },
    );
  }, []);

  const switchChain = (next: ChainId) => {
    if (next === config.chain) return;
    setConfig((p) => {
      const fresh = defaultConfigForChain(next);
      return {
        ...fresh,
        rpcPassword: p.rpcPassword || generateRpcPassword(32),
        txindex: p.txindex,
        pruning: p.pruning,
        pruneSizeMB: p.pruneSizeMB,
        ufw: p.ufw,
        systemd: p.systemd,
        dedicatedUser: p.dedicatedUser,
        dbCacheMB: p.dbCacheMB,
        maxConnections: p.maxConnections,
        enableSwap: p.enableSwap,
        swapSizeGB: p.swapSizeGB,
      };
    });
  };

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <header className="mb-10 max-w-3xl">
        <p className="text-mono-label text-brass">Node setup</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight md:text-5xl">
          Spin up a <span className="text-primary">{spec.displayName}</span> full
          node.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Pick the settings, copy the one-liner — or grab a self-contained{" "}
          <span className="font-mono text-foreground/90">install.sh</span> with
          the service, firewall and monitor agent already wired up. Built for a
          fresh Ubuntu 22.04 or 24.04 LTS box (amd64), bare metal or cloud.
        </p>
        <ChainSelector chain={config.chain} onChange={switchChain} />
      </header>

      <StatStrip chain={config.chain} />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="mt-12 lg:col-span-5">
          <ConfigForm config={config} setConfig={setConfig} />
        </section>
        <section className="mt-12 lg:col-span-7 lg:sticky lg:top-24">
          <div className="mb-4 flex items-center gap-3">
            <h2 className="text-mono-label text-primary">
              2. Deployment output
            </h2>
            <div className="h-px flex-1 bg-border" />
          </div>
          <OutputTabs config={config} />
        </section>
      </div>

      <CommonCommands config={config} />
    </main>
  );
}
