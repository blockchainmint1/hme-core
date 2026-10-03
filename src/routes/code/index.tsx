import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const title = "Code & Releases — TEXITcoin Core";
const description =
  "TEXITcoin Core releases, active development, consensus upgrades, patches, build guides, and security work.";

export const Route = createFileRoute("/code/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/code" }],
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
    tag: "v0.25.2",
    date: "10 June 2026",
    state: "current",
    headline: "Fresh nodes can sync again",
    plain: "The stable release running across the main fleet today.",
    changes: [
      "Fresh nodes can complete the peer handshake and sync from block zero",
      "Node authentication and the root key became optional after block 309,877",
      "Existing synced nodes remained compatible",
    ],
    who: "Recommended for every node today. The pool and Pionex boxes still need their planned fixes-only update from v0.25.1.",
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
  to: "/code/send-to-many" | "/code/difficulty" | "/code/checkpoint-security";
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
            <span className="text-mono-label text-muted-foreground">released 10 June 2026</span>
          </div>
          <p className="mt-5 font-display text-4xl text-foreground">v0.25.2</p>
          <p className="mt-2 text-lg text-foreground">The stable network release</p>
          <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
            Fixed fresh-node syncing while preserving the open-network and pool reward rules
            introduced in v0.25.1. This is the release new nodes should install today.
          </p>
        </div>
        <div className="border-t border-border py-8 md:border-t-0 md:pl-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-primary/50 px-2.5 py-1 text-mono-label text-primary">in development</span>
            <span className="text-mono-label text-muted-foreground">activation not scheduled</span>
          </div>
          <p className="mt-5 font-display text-4xl text-foreground">v0.26.0</p>
          <p className="mt-2 text-lg text-foreground">The next coordinated upgrade</p>
          <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
            Bulk Omni payments and smoother per-block difficulty are being assembled and tested.
            Checkpoint security is under review. Mainnet heights remain deliberately unset.
          </p>
        </div>
      </section>

      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-mono-label text-primary">v0.26.0 work</p>
            <h2 className="mt-2 font-display text-3xl text-foreground">Features and upgrades</h2>
          </div>
          <span className="text-mono-label text-muted-foreground">3 workstreams</span>
        </div>
        <div className="mt-7 grid gap-4 lg:grid-cols-3">
          <FeatureTile
            to="/code/send-to-many"
            eyebrow="Omni layer 2"
            title="Send To Many"
            description="One Omni transaction can pay many recipients. Read the design, download the patch, build it, and reproduce the regtest proof."
            status="proven on regtest"
          />
          <FeatureTile
            to="/code/difficulty"
            eyebrow="Proof of work"
            title="Smoother difficulty"
            description="Replace 40-block jumps with a smaller adjustment every block, reducing the pool’s repeated fast-and-slow seesaw."
            status="patch ready · test next"
          />
          <FeatureTile
            to="/code/checkpoint-security"
            eyebrow="Chain security"
            title="Checkpoint security"
            description="Understand private higher-work forks, what majority hashpower can and cannot do, and the proposed limit on deep history rewrites."
            status="design review"
          />
        </div>
      </section>

      <section className="mt-20 grid gap-5 md:grid-cols-3">
        <Answer q="Why is v0.26.0 a minor release?">
          <p>It changes rules every validating node must understand identically. That requires a coordinated upgrade, not a routine fixes-only update.</p>
        </Answer>
        <Answer q="When does it activate?">
          <p>No mainnet activation height has been chosen. The placeholder stays at 999,999,999 until testing and operator coordination are complete.</p>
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
    </main>
  );
}
