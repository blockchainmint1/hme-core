import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/canary")({
  head: () => ({
    meta: [
      { title: "Node Canary — monitor the patched node | TXC Core" },
      {
        name: "description",
        content:
          "One paste, 30 seconds: a read-only health check that proves the patched TEXITcoin node built correctly, is in consensus with the network, and still has the Send To Many gate closed.",
      },
      { property: "og:title", content: "Node Canary | TXC Core" },
      {
        property: "og:description",
        content:
          "Read-only node health check: build identity, RPC liveness, consensus hash match, Omni parser, Send To Many wiring, host health.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CanaryPage,
});

function Code({ children }: { children: ReactNode }) {
  return (
    <pre className="mt-4 overflow-x-auto rounded-md border border-border bg-card/60 p-4 text-xs leading-6 text-foreground">
      <code>{children}</code>
    </pre>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-10">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-mono-label text-primary">{n}</span>
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      </div>
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}

const CHECKS: Array<[string, string]> = [
  [
    "1. Build identity",
    "Binaries exist, when they were built, which branch and commit they came from, whether the tree is clean, and that all four Send To Many source markers are really in the code.",
  ],
  [
    "2. Daemon + RPC",
    "texitcoind running, uptime, memory, RPC answering, peer count, reported subversion.",
  ],
  [
    "3. Chain sync + consensus",
    "Blocks vs headers, height against the public network, and — the important one — the block hash at our own tip compared with the network's. Same height plus same hash means this build computes the same chain as everyone else.",
  ],
  [
    "4. Omni layer",
    "omni_getinfo answers, which Omni version, and whether the Omni parser is level with the chain tip.",
  ],
  [
    "5. Send To Many",
    "Both new RPCs registered, the payload encoder reproduces the upstream test vector byte-for-byte, feature 19 is still closed on mainnet, no surprise pending activations, and a bulk send is refused before activation.",
  ],
  [
    "6. Host health",
    "Disk, memory, swap, load, out-of-memory kills, and fatal lines in the node's recent log.",
  ],
  [
    "7. Baseline",
    "Compares against a snapshot you take before a change: did the chain actually advance, did the binary change under us.",
  ],
];

function CanaryPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link to="/" className="text-mono-label text-brass hover:text-foreground">
          ← TXC Core
        </Link>

        <h1 className="mt-8 text-3xl font-semibold text-foreground">
          Node canary — did it work, and is it still working?
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          One paste, about thirty seconds, and you get a single verdict: ALL GREEN, PASS with
          warnings, or FAIL. Everything it does is a read — it never sends coins, signs
          anything, or changes node state. Run it right after the build, then any time you
          want to know the node is still healthy and still in agreement with the network.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/install/node-canary.sh"
            download
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Download node-canary.sh
          </a>
          <Link
            to="/patch"
            className="rounded-md border border-border px-4 py-2 text-sm text-foreground hover:bg-card"
          >
            Patch &amp; build guide
          </Link>
        </div>

        <Section n="01" title="Run it">
          <p>
            On the node box (EC2 Instance Connect browser terminal, user <code>ubuntu</code>),
            paste this:
          </p>
          <Code>{`curl -fsSL "https://core.honest.money/install/node-canary.sh?v=$(date +%s)" | bash`}</Code>
          <p>
            The <code>?v=</code> part just defeats caching, so you always get the newest
            version of the check. No <code>sudo</code> needed — it only reads.
          </p>
        </Section>

        <Section n="02" title="Baseline before a change, check after">
          <p>
            Before you restart, reconfigure, or rebuild anything, take a snapshot. Then the
            check afterwards can tell you whether the chain actually kept moving and whether
            the binary changed under you.
          </p>
          <Code>{`# before
curl -fsSL https://core.honest.money/install/node-canary.sh | bash -s BASELINE

# after
curl -fsSL https://core.honest.money/install/node-canary.sh | bash`}</Code>
          <p>
            During the first sync, watch mode prints a one-line progress report every minute
            so you can see the height climb:
          </p>
          <Code>{`curl -fsSL https://core.honest.money/install/node-canary.sh | bash -s WATCH 30`}</Code>
        </Section>

        <Section n="03" title="What it checks">
          <div className="mt-2 space-y-4">
            {CHECKS.map(([title, what]) => (
              <div key={title} className="border-b border-border/60 pb-4">
                <p className="font-mono text-xs text-foreground">{title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{what}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section n="04" title="Reading the verdict">
          <p>
            <strong className="text-foreground">ALL GREEN</strong> — patched node built,
            running, in consensus with the network, and the Send To Many gate is still closed.
            That is the state we want for now.
          </p>
          <p>
            <strong className="text-foreground">PASS with warnings</strong> — nothing is
            broken. During the first hours the usual warnings are "still catching up" and
            "only a few peers". Re-run in ten minutes and they clear themselves.
          </p>
          <p>
            <strong className="text-foreground">FAIL</strong> — something real. The three
            that matter most: source markers missing (the patch did not fully apply), encoder
            output not matching the test vector (wrong wire format — do not use this build),
            or a block hash that differs from the network at the same height (this node has
            forked off on its own chain).
          </p>
          <p>
            If you get a FAIL, copy the whole output into the chat and we will fix it from
            there.
          </p>
        </Section>

        <Section n="05" title="Why a canary and not a dashboard">
          <p>
            A dashboard tells you what a node claims about itself. A canary asks the questions
            that catch the failures that look fine from the outside: a node that is perfectly
            healthy but quietly on its own fork, an encoder that produces bytes nobody else
            accepts, a feature gate that opened before the other operators upgraded. Every one
            of those reports "running, synced, no errors" right up until it costs somebody
            money.
          </p>
          <p>
            Same approach we run on the mining side, where a stratum that looked perfectly
            healthy took four chains down for ninety minutes.
          </p>
        </Section>
      </div>
      <SiteFooter />
    </div>
  );
}
