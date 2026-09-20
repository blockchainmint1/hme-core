import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";
import { UpgradeBoard } from "@/components/UpgradeBoard";
import { NotesPanel } from "@/components/NotesPanel";
import { NodeProbe } from "@/components/NodeProbe";
import {
  assetsQuery,
  targetsQuery,
  recentChecksQuery,
  chainSnapshotsQuery,
  buildStatuses,
  type TargetStatus,
} from "@/lib/monitor-queries";
import type { Asset, ChainSnapshot, MonitorTarget } from "@/lib/monitor-types";
import { fmtInt } from "@/lib/monitor-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "Honest Money Ecosystem — TXC, ISK & ZCU Development, Monitoring & Health",
      },
      {
        name: "description",
        content:
          "The engineering home of the Honest Money ecosystem: TEXITcoin, Iskander and ZeroChill development, live network monitoring, node health, ecosystem updates, and the Send To Many upgrade for the Omni layer 2.",
      },
      {
        property: "og:title",
        content: "Honest Money Ecosystem — TXC, ISK & ZCU Development, Monitoring & Health",
      },
      {
        property: "og:description",
        content:
          "Protocol upgrades, live chain monitoring, node health and rollout plans for TEXITcoin, Iskander and ZeroChill — in the open, on core.honest.money.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-sm tracking-tight">
            Honest <span className="text-primary">Money</span>
          </Link>
          <nav className="flex items-center gap-5">
            <Link
              to="/backport"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Spec
            </Link>
            <Link
              to="/patch"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Patch &amp; build
            </Link>
            <Link
              to="/monitor"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Monitor
            </Link>
            <Link
              to="/versions"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Versions
            </Link>


            <a

              href="https://texitcoin.org/build"
              target="_blank"
              rel="noreferrer"
              className="hidden text-mono-label text-muted-foreground hover:text-foreground sm:block"
            >
              Build docs
            </a>
            <a
              href="https://github.com/blockchainmint1/texitcoin"
              target="_blank"
              rel="noreferrer"
              className="hidden text-mono-label text-muted-foreground hover:text-foreground sm:block"
            >
              Repo
            </a>
            {loading ? null : user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await supabase.auth.signOut();
                  navigate({ to: "/auth" });
                }}
              >
                Sign out
              </Button>
            ) : (
              <Button size="sm" onClick={() => navigate({ to: "/auth" })}>
                Sign in
              </Button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pt-16">
        <section>
          <div className="h-px w-24 ember-rule" />
          <p className="mt-6 text-mono-label text-primary">
            honest.money · ecosystem engineering &amp; monitoring
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.08] sm:text-6xl">
            The Honest Money ecosystem,
            <span className="text-brass"> built and watched in the open</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground">
            This is the engineering home for everything Honest Money: the TEXITcoin
            blockchain and its Omni layer 2, the Iskander (ISK) chain, and the ZeroChill
            (ZCU) network. Protocol upgrades, live monitoring, node health, and rollout
            plans — all published here, so nothing about how these networks evolve is a
            mystery to the people running them.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/monitor">Check network health</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/patch">Read the current upgrade</Link>
            </Button>
          </div>
        </section>

        <EcosystemHealth />

        <section className="mt-16">
          <p className="text-mono-label text-primary">What lives here</p>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                k: "Development",
                v: "Specs and patches",
                d: "Every change to the core software is published as a written spec and an applyable patch against the public repository.",
              },
              {
                k: "Monitoring",
                v: "Three networks, one board",
                d: "Nodes, RPC endpoints, explorers, the mining pool and ecosystem services across TXC, ISK and ZCU — swept every 15 minutes.",
              },
              {
                k: "Health",
                v: "Uptime, latency, chain state",
                d: "Block heights, peer counts, mempool pressure and per-service uptime, so an outage is spotted before users notice.",
              },
              {
                k: "Updates",
                v: "What changes, and when",
                d: "Feature activations, operator coordination, and rollout plans — announced and explained here before they reach the networks.",
              },
            ].map((item) => (
              <div key={item.k} className="panel p-5">
                <dt className="text-mono-label text-muted-foreground">{item.k}</dt>
                <dd className="mt-2 font-display text-lg text-foreground">{item.v}</dd>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="panel mt-16 p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-mono-label text-primary">In flight now · TEXITcoin</p>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">
                Send To Many — bulk Omni token transfers
              </h2>
            </div>
            <span className="rounded-full border border-border px-3 py-1 text-mono-label text-muted-foreground">
              status: proven on regtest · operator coordination next
            </span>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
            The Omni layer running on TXC today predates the Send To Many transaction
            type, so every token payout is one transaction per recipient. We backported
            Omni transaction type 7 into the TEXITcoin Core 0.25.2 tree — one patch,
            gated behind a consensus activation so the network only switches when
            operators are ready. It is proven end to end on a private test chain; next
            comes upgrading every node that shows balances to humans, then picking an
            activation block.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/backport">The spec</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/patch">The patch &amp; build guide</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/canary">The node canary</Link>
            </Button>
            <Button asChild variant="outline">
              <a
                href="https://github.com/blockchainmint1/texitcoin"
                target="_blank"
                rel="noreferrer"
              >
                The repository
              </a>
            </Button>
          </div>
        </section>

        <section className="mt-16 panel p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-mono-label text-primary">Ecosystem monitor</p>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">
                Every network, every service, every 15 minutes
              </h2>
            </div>
            <Button asChild variant="outline">
              <Link to="/monitor">Open the monitor</Link>
            </Button>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                k: "Nodes & RPC",
                d: "Which nodes are up, their versions, peer counts and latency — with automatic discovery of new peers.",
                to: "/monitor/nodes",
              },
              {
                k: "Mining & payouts",
                d: "Pool health, network hashrate, and daily payout runs across the ecosystem.",
                to: "/monitor/mining",
              },
              {
                k: "Chain state",
                d: "Block heights, best-block hashes, difficulty and mempool trends for TXC, ISK and ZCU side by side.",
                to: "/monitor/chain",
              },
            ].map((item) => (
              <Link
                key={item.k}
                to={item.to}
                className="rounded-lg border border-border p-4 transition-colors hover:border-brass"
              >
                <p className="text-mono-label text-brass">{item.k}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.d}</p>
              </Link>
            ))}
          </div>
        </section>

        {loading ? null : user ? (
          <>
            <NodeProbe />
            <UpgradeBoard />
            <NotesPanel />
          </>
        ) : (
          <section className="mt-16 border-t border-border pt-10">
            <h2 className="text-xl font-semibold">Contributor workspace</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              The live task board, build notes, and node probe are for the contributors
              doing the work. Everything that matters — specs, patches, monitor data, and
              results — is published publicly on this site.
            </p>
            <Button className="mt-6" variant="outline" onClick={() => navigate({ to: "/auth" })}>
              Sign in
            </Button>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

type AssetHealth = {
  asset: Asset;
  total: number;
  up: number;
  state: "ok" | "degraded" | "down" | "unknown";
  snapshot: ChainSnapshot | undefined;
};

function computeHealth(
  assets: Asset[],
  targets: MonitorTarget[],
  checks: TargetStatus[],
  snapshots: ChainSnapshot[],
): AssetHealth[] {
  return assets.map((asset) => {
    const sym = asset.symbol.toLowerCase();
    const mine = checks.filter(
      (s) => s.target.asset.toLowerCase() === sym && s.target.enabled && s.latest,
    );
    const up = mine.filter((s) => s.latest?.ok).length;
    const state: AssetHealth["state"] =
      mine.length === 0 ? "unknown" : up === mine.length ? "ok" : up === 0 ? "down" : "degraded";
    return { asset, total: mine.length, up, state, snapshot: snapshots.find((c) => c.asset.toLowerCase() === sym) };
  });
}

const STATE_STYLES: Record<AssetHealth["state"], { label: string; className: string; dotBg: string }> = {
  ok: { label: "all systems up", className: "text-up", dotBg: "bg-up" },
  degraded: { label: "partial outage", className: "text-warn", dotBg: "bg-warn" },
  down: { label: "down", className: "text-down", dotBg: "bg-down" },
  unknown: { label: "no data yet", className: "text-muted-foreground", dotBg: "bg-muted-foreground" },
};

function EcosystemHealth() {
  const { data: assets } = useQuery(assetsQuery);
  const { data: targets } = useQuery(targetsQuery);
  const { data: checks } = useQuery(recentChecksQuery);
  const { data: snapshots } = useQuery(chainSnapshotsQuery);

  if (!assets || !targets || !checks) return null;

  const health = computeHealth(assets, targets, buildStatuses(targets, checks), snapshots ?? []);

  return (
    <section className="mt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-mono-label text-primary">Live ecosystem health</p>
        <Link to="/monitor" className="text-mono-label text-brass hover:text-foreground">
          Full monitor →
        </Link>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {health.map(({ asset, total, up, state, snapshot }) => {
          const style = STATE_STYLES[state];
          return (
            <div key={asset.symbol} className="panel p-5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="font-display text-lg text-foreground">
                    {asset.symbol}{" "}
                    <span className="text-sm text-muted-foreground">{asset.name}</span>
                  </p>
                  {asset.tagline ? (
                    <p className="mt-1 text-sm text-muted-foreground">{asset.tagline}</p>
                  ) : null}
                </div>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span className="relative inline-flex h-2.5 w-2.5 shrink-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${style.dotBg} ${
                        state === "ok" ? "live-dot" : ""
                      }`}
                    />
                  </span>
                  <span className={style.className}>{style.label}</span>
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-mono-label text-muted-foreground">Services up</dt>
                  <dd className="num mt-1 text-foreground">
                    {total === 0 ? "--" : `${up}/${total}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-mono-label text-muted-foreground">Block height</dt>
                  <dd className="num mt-1 text-foreground">{fmtInt(snapshot?.height ?? null)}</dd>
                </div>
                <div>
                  <dt className="text-mono-label text-muted-foreground">Connections</dt>
                  <dd className="num mt-1 text-foreground">
                    {fmtInt(snapshot?.connections ?? null)}
                  </dd>
                </div>
                <div>
                  <dt className="text-mono-label text-muted-foreground">Mempool</dt>
                  <dd className="num mt-1 text-foreground">
                    {fmtInt(snapshot?.mempool_tx_count ?? null)}
                  </dd>
                </div>
              </dl>
              {asset.site_url ? (
                <a
                  href={asset.site_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-block text-mono-label text-brass hover:text-foreground"
                >
                  {asset.site_url.replace(/^https?:\/\//, "")} ↗
                </a>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
