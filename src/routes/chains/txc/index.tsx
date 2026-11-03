import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const title = "Code & Releases — TEXITcoin Core";
const description =
  "TEXITcoin Core releases, active development, consensus upgrades, patches, build guides, and security work.";

export const Route = createFileRoute("/chains/txc/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains/txc" }],
  }),
  component: CodePage,
});

type ReleaseState = "current" | "next" | "past";

type Release = {
  tag: string;
  date: string;
  state: ReleaseState;
  headline: string;
  plain: string;
  changes: string[];
  who: string;
};

const RELEASES: Release[] = [
  {
    tag: "v0.26.1",
    date: "5 October 2026",
    state: "current",
    headline: "Send To Many + smoother difficulty, live at block 364,100",
    plain: "The first coordinated rules upgrade since v0.25.1. Both new rules switch on at block 364,100 (about 6 October 2026, 16:30 UTC).",
    changes: [
      "Send To Many: one Omni token transaction pays many recipients (type 7, feature 19)",
      "Smoother difficulty: small adjustment every block from the last 60 blocks (LWMA-1), replacing 40-block jumps",
      "New mainnet checkpoint at block 362,494",
      "Public downloads for Ubuntu 22.04 and 24.04, with mining switched off; pools use a separate private build",
      "v0.26.0 was never shipped — a checkpoint typo made it unbuildable, fixed in v0.26.1",
    ],
    who: "Every node, before block 364,100. Our fleet (node1, node2, node3, node-txc, node-mempool, Pionex) is already upgraded; the pool box upgrades last with its private mining build.",
  },
  {
    tag: "v0.25.2",
    date: "10 June 2026",
    state: "past",
    headline: "Fresh nodes can sync again",
    plain: "The stable release before v0.26.1.",
    changes: [
      "Fresh nodes can complete the peer handshake and sync from block zero",
      "Node authentication and the root key became optional after block 309,877",
      "Existing synced nodes remained compatible",
    ],
    who: "Superseded. Nodes still on v0.25.2 split off the network at block 364,100.",
  },
  {
    tag: "v0.25.1",
    date: "8 June 2026",
    state: "past",
    headline: "New reward address, open network",
    plain: "Mining rewards moved to the current pool address and permission certificates stopped being required.",
    changes: [
      "New coinbase reward address enforced from block 309,877",
      "Every reward output must pay the pool-controlled address",
      "X.509 peer authentication became optional after the activation block",
    ],
    who: "All miners and node operators upgraded before block 309,877.",
  },
  {
    tag: "v0.25.0",
    date: "21 May 2026",
    state: "past",
    headline: "Coinbase address enforcement",
    plain: "Introduced the consensus rule that mining rewards must go to the agreed pool address.",
    changes: ["Coinbase address validation", "Live chain parameters", "Release version bump"],
    who: "Miners and validating nodes.",
  },
  {
    tag: "v0.24.0",
    date: "26 March 2026",
    state: "past",
    headline: "Merged mining identity and deployment",
    plain: "Set the chain identity for merged mining and made the node easier to deploy.",
    changes: ["Updated AuxPoW chain ID", "Difficulty changes", "Ubuntu 22.04 and 24.04 Docker builds"],
    who: "Miners and container operators.",
  },
  {
    tag: "v0.23.0",
    date: "2 March 2026",
    state: "past",
    headline: "The Omni token layer arrives",
    plain: "TEXITcoin gained its token layer, which the next release extends with bulk transfers.",
    changes: ["OmniLite token layer", "Reward-address validation", "Mainnet parameters and build fixes"],
    who: "Every node computing token balances.",
  },
  {
    tag: "v0.22.0",
    date: "17 May 2025",
    state: "past",
    headline: "The base chain",
    plain: "The starting point for TEXITcoin before the token layer arrived.",
    changes: ["Bitcoin Core-derived base", "Scrypt proof of work", "AuxPoW merged-mining foundations"],
    who: "Historic; no current node should run this release.",
  },
];

const STATE_LABEL: Record<ReleaseState, string> = {
  current: "running now",
  next: "next release",
  past: "superseded",
};

function badgeClass(state: ReleaseState) {
  if (state === "current") return "border-up/50 text-up";
  if (state === "next") return "border-primary/50 text-primary";
  return "border-border text-muted-foreground";
}

function FeatureTile({
  to,
  eyebrow,
  title: tileTitle,
  description: tileDescription,
  status,
}: {
  to: "/chains/txc/send-to-many" | "/chains/txc/difficulty" | "/chains/txc/checkpoint-security";
  eyebrow: string;
  title: string;
  description: string;
  status: string;
}) {
  return (
    <Link
      to={to}
      className="group flex min-h-64 flex-col rounded-md border border-border bg-card/50 p-6 transition-colors hover:border-brass"
    >
      <p className="text-mono-label text-primary">{eyebrow}</p>
      <h3 className="mt-5 font-display text-2xl text-foreground">{tileTitle}</h3>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">{tileDescription}</p>
      <div className="mt-auto flex items-end justify-between gap-4 pt-8">
        <span className="text-mono-label text-muted-foreground">{status}</span>
        <span aria-hidden="true" className="text-xl text-brass transition-transform group-hover:translate-x-1">→</span>
      </div>
    </Link>
  );
}

function Answer({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-card/50 p-5">
      <p className="text-mono-label text-brass">{q}</p>
      <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-card/60 p-4 text-xs leading-6 text-foreground">
      <code>{children}</code>
    </pre>
  );
}

function CodePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 pt-16">
      <div className="h-px w-24 ember-rule" />
      <p className="mt-6 text-mono-label text-primary">TEXITcoin Core</p>
      <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight text-foreground sm:text-6xl">
        Releases, features, and network rules.
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-8 text-muted-foreground">
        One home for the code running today and the coordinated changes planned next. Every
        consensus upgrade includes its reasoning, patch, test evidence, and rollout requirements.
      </p>

      <div className="mt-8 max-w-3xl rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
        <strong className="text-destructive">Release files are for non-mining nodes only.</strong>{" "}
        The official TXC release zips are built with mining switched off (no getblocktemplate,
        submitblock or createauxblock). Never install them on a mining pool. Pools need a separate
        mining (auxpow) build from source.
      </div>

      <section className="mt-14 grid border-y border-border md:grid-cols-2">
        <div className="py-8 pr-0 md:border-r md:border-border md:pr-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-up/50 px-2.5 py-1 text-mono-label text-up">running now</span>
            <span className="text-mono-label text-muted-foreground">released 5 October 2026</span>
          </div>
          <p className="mt-5 font-display text-4xl text-foreground">v0.26.1</p>
          <p className="mt-2 text-lg text-foreground">Bulk payments + smoother difficulty</p>
          <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
            Both new rules switch on together at <strong className="text-foreground">block 364,100</strong>{" "}
            (expected around 6 October 2026, 16:30 UTC). Every node must run v0.26.1 before
            then. Builds for Ubuntu 22.04 and 24.04.
          </p>
        </div>
        <div className="border-t border-border py-8 md:border-t-0 md:pl-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-primary/50 px-2.5 py-1 text-mono-label text-primary">on deck</span>
            <span className="text-mono-label text-muted-foreground">activation not scheduled</span>
          </div>
          <p className="mt-5 font-display text-4xl text-foreground">v0.27.0</p>
          <p className="mt-2 text-lg text-foreground">Bigger Send To Many + rolling checkpoint</p>
          <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
            Larger Omni payloads so wallets can pay more than 7 receivers in one send; a rolling
            checkpoint that refuses any reorg deeper than 2,000 blocks (about 4–5 days), so running
            nodes stay protected between releases; plus reproducible builds with published hashes.
            Still in planning; no block chosen.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <p className="text-mono-label text-primary">Looking further out</p>
        <Link
          to="/chains/txc/privacy"
          className="group mt-3 flex flex-col rounded-md border border-border bg-card/50 p-6 transition-colors hover:border-brass sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        >
          <div>
            <h3 className="font-display text-xl text-foreground">Privacy — options on the table</h3>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
              A working discussion of what a transparent chain leaks, the wallet and network fixes we
              can ship cheaply, and an honest assessment of protocol-level privacy — nothing decided
              yet.
            </p>
          </div>
          <div className="mt-4 flex shrink-0 items-center gap-4 sm:mt-0">
            <span className="text-mono-label text-muted-foreground">discussion</span>
            <span aria-hidden="true" className="text-xl text-brass transition-transform group-hover:translate-x-1">→</span>
          </div>
        </Link>
      </section>

      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-mono-label text-primary">v0.26.1 and next</p>
            <h2 className="mt-2 font-display text-3xl text-foreground">Features and upgrades</h2>
          </div>
          <span className="text-mono-label text-muted-foreground">3 workstreams</span>
        </div>
        <div className="mt-7 grid gap-4 lg:grid-cols-3">
          <FeatureTile
            to="/chains/txc/send-to-many"
            eyebrow="Omni layer 2"
            title="Send To Many"
            description="One Omni transaction can pay many recipients. Read the design, download the patch, build it, and reproduce the regtest proof."
            status="v0.26.1 · live at block 364,100"
          />
          <FeatureTile
            to="/chains/txc/difficulty"
            eyebrow="Proof of work"
            title="Smoother difficulty"
            description="Replace 40-block jumps with a smaller adjustment every block, reducing the pool’s repeated fast-and-slow seesaw."
            status="v0.26.1 · live at block 364,100"
          />
          <FeatureTile
            to="/chains/txc/checkpoint-security"
            eyebrow="Chain security"
            title="Checkpoint security"
            description="Understand private higher-work forks, what majority hashpower can and cannot do, and how the checkpoint at block 362,494 locks settled history."
            status="v0.26.1 · checkpoint 362,494 shipped"
          />
        </div>
      </section>

      <section className="mt-20 grid gap-5 md:grid-cols-3">
        <Answer q="Why is v0.26 a minor release?">
          <p>It changes rules every validating node must understand identically. That requires a coordinated upgrade, not a routine fixes-only update.</p>
        </Answer>
        <Answer q="When does it activate?">
          <p>Block 364,100 — expected around 6 October 2026, 16:30 UTC. Send To Many and the new difficulty rule both switch on at that block. Nodes still on v0.25.2 will split off the network there.</p>
        </Answer>
        <Answer q="When is v1.0.0?">
          <p>After the new rules are proven in production, public nodes agree on one release, and no consensus change remains queued behind it.</p>
        </Answer>
      </section>

      <section className="mt-20">
        <h2 className="font-display text-3xl text-foreground">Release history</h2>
        <p className="mt-2 text-sm text-muted-foreground">The current release first, followed by the path that produced it.</p>
        <div className="mt-8 space-y-4">
          {RELEASES.map((release) => (
            <article key={release.tag} className="rounded-md border border-border bg-card/40 p-6">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-xl text-foreground">{release.tag}</h3>
                <span className={`rounded-full border px-2.5 py-0.5 text-mono-label ${badgeClass(release.state)}`}>
                  {STATE_LABEL[release.state]}
                </span>
                <span className="text-mono-label text-muted-foreground">{release.date}</span>
              </div>
              <p className="mt-3 text-base text-foreground">{release.headline}</p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{release.plain}</p>
              <ul className="mt-4 grid gap-2 md:grid-cols-2">
                {release.changes.map((change) => (
                  <li key={change} className="flex gap-3 text-sm leading-7 text-muted-foreground">
                    <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-brass" />
                    <span>{change}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
                <span className="text-mono-label text-brass">Who must upgrade — </span>{release.who}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-20 border-t border-border pt-10">
        <h2 className="font-display text-2xl text-foreground">Release numbering</h2>
        <div className="mt-5 grid gap-6 text-sm leading-7 text-muted-foreground md:grid-cols-3">
          <p><strong className="text-foreground">Patch: 0.25.1 → 0.25.2</strong><br />Fixes and polish. Safe to install without a coordinated activation.</p>
          <p><strong className="text-foreground">Minor: 0.25 → 0.26</strong><br />Network rules change. Everyone upgrades before an announced activation block.</p>
          <p><strong className="text-foreground">Major: 0 → 1</strong><br />The network is considered stable, open, and ready for its long-term contract.</p>
        </div>
      </section>

      <section className="mt-20 border-t border-border pt-10">
        <h2 className="font-display text-2xl text-foreground">Runtime dependencies</h2>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
          The release zips link against each Ubuntu release&rsquo;s shared libraries, and a fresh
          install doesn&rsquo;t ship all of them. This list is read directly off the shipped
          v0.26.1 binaries — install it before starting the node, and before you stop the old
          daemon so downtime is only the file swap.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-md border border-border bg-card/50 p-5">
            <p className="text-mono-label text-brass">Ubuntu 22.04</p>
            <Code>{`sudo apt update && sudo apt install -y \\
    libboost-filesystem1.74.0 libboost-thread1.74.0 \\
    libevent-2.1-7 libevent-pthreads-2.1-7 libssl3 \\
    libzmq5 libfmt8 libsqlite3-0 libdb5.3++ libminiupnpc17`}</Code>
          </div>
          <div className="rounded-md border border-border bg-card/50 p-5">
            <p className="text-mono-label text-brass">Ubuntu 24.04</p>
            <Code>{`sudo apt update && sudo apt install -y \\
    libboost-filesystem1.83.0 libboost-thread1.83.0 \\
    libevent-2.1-7t64 libevent-pthreads-2.1-7t64 libssl3t64 \\
    libzmq5 libfmt9 libsqlite3-0 libdb5.3++ libminiupnpc17`}</Code>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground">
          The one most often missed is <code className="text-brass">libdb5.3++</code> — it provides{" "}
          <code>libdb_cxx-5.3.so</code>, the Berkeley DB wallet library the binaries link against on
          both Ubuntu versions. Core system libraries (libc6, libstdc++6) come with every install
          and are not listed. Building from source is a different list: see{" "}
          <code>doc/dependencies.md</code> in the repository.
        </p>
      </section>
    </main>
  );
}
