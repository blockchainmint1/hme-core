import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/versions")({
  head: () => ({
    meta: [
      { title: "Version history — TEXITcoin Core releases | TXC Core" },
      {
        name: "description",
        content:
          "Every TEXITcoin Core release from v0.22.0 to v0.25.2: what changed, which blocks it affected, who had to upgrade, and the road to v1.0.0.",
      },
      { property: "og:title", content: "TEXITcoin Core version history" },
      {
        property: "og:description",
        content:
          "What changed in each TEXITcoin Core release, the version running today, what ships next, and the conditions for v1.0.0.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VersionsPage,
});

type Release = {
  tag: string;
  date: string;
  state: "current" | "past" | "next" | "future";
  headline: string;
  plain: string;
  changes: string[];
  who: string;
  commit?: string;
  files?: string;
};

const RELEASES: Release[] = [
  {
    tag: "v1.0.0",
    date: "not scheduled yet",
    state: "future",
    headline: "Open, stable, bulk-capable network",
    plain:
      "The version that says the network is finished growing up: permissionless, bulk token transfers live, every public node on the same code.",
    changes: [
      "Send To Many activated on mainnet and used in production",
      "All seed nodes under our control and running the same release",
      "A published node census showing every reachable node upgraded",
      "No pending consensus changes queued behind it",
      "Reproducible release binaries published on GitHub",
    ],
    who: "Everyone — but only after the network has already been running the code for a while.",
  },
  {
    tag: "v0.26.0",
    date: "next release",
    state: "next",
    headline: "Send To Many (bulk token transfers)",
    plain:
      "One transaction pays many people at once. Proven working on a private test chain; waiting on other node operators before it goes live.",
    changes: [
      "New Omni transaction type 7 with two new commands: omni_sendtomany and omni_createpayload_sendtomany",
      "Feature gate 19 — the ability is dormant until an activation block is announced",
      "Change output pinned to the end of the transaction so receiver positions never shift",
      "Additional seed nodes baked in: node3.texitcoin.org and node-txc.honest.money",
    ],
    who: "Every node that shows token balances to people: explorer, exchanges, the mining pool, wallets.",
    commit: "feature/send-to-many (3 commits, 17 files)",
  },
  {
    tag: "v0.25.2",
    date: "10 June 2026",
    state: "current",
    headline: "Fresh nodes can sync again",
    plain:
      "A brand-new node could not join the network at all. This release fixed that, so anyone can download and sync from scratch.",
    changes: [
      "Nodes without an auth key can complete the peer handshake instead of being cut off",
      "Outbound handshake sends an empty auth payload rather than aborting",
      "Mainnet treats node authentication as optional automatically, since block 309,877 has passed — this fixed the trap where a node at height 0 could never reach the activation height",
      "The -texitkey root key setting is now optional too; nodes without it log a note and carry on",
    ],
    who: "Anyone setting up a new node. Existing nodes were unaffected.",
    commit: "3d10743f",
    files: "2 files changed",
  },
  {
    tag: "v0.25.1",
    date: "8 June 2026",
    state: "past",
    headline: "New reward address, open network",
    plain:
      "Mining rewards moved to a new address, and the network stopped requiring a permission certificate to join.",
    changes: [
      "New coinbase reward address TjfL5Kq58h8VaJMWRkHi2T5wxA5eV6HVwB from block 309,877",
      "Previous address TdaxfTr1sBjoPNbZLSWpaXxSc6bxJsNyc2 still enforced for blocks 301,770–309,876",
      "Both the miner and every validating node enforce the correct address — wrong-address blocks are rejected",
      "X.509 peer authentication became optional after block 309,877: before it, unauthenticated peers were disconnected; after it, they are welcomed",
      "Separate nNodeAuthOptionalHeight consensus setting",
      "Fixed a memory leak on the authentication failure path",
      "Qt desktop wallet build fixed; overview page relaid out on a proper grid",
      "Fixed a --version crash caused by a copyright year mismatch",
    ],
    who: "All miners and node operators, before block 309,877. Older nodes reject blocks after that height.",
    commit: "8489c61e",
    files: "14 files changed, 11 commits",
  },
  {
    tag: "v0.25.0",
    date: "21 May 2026",
    state: "past",
    headline: "Coinbase address enforcement",
    plain:
      "Introduced the rule that mining rewards must go to a specific, agreed address, plus the chain settings for deployment.",
    changes: [
      "Coinbase address validation added",
      "Chain parameters updated for the live network",
      "Version bump",
    ],
    who: "Miners and node operators.",
    commit: "ad7385d3",
    files: "8 files changed, 4 commits",
  },
  {
    tag: "v0.24.0",
    date: "26 March 2026",
    state: "past",
    headline: "Merged mining identity and Docker",
    plain:
      "Set the chain's identity for merged mining, smoothed out difficulty, and made the node easy to run in a container.",
    changes: [
      "Changed the TXC AuxPoW chain ID",
      "Difficulty adjustment updated",
      "Dockerfiles for Ubuntu 22.04 and 24.04",
      "Chain parameters configured for deployment",
    ],
    who: "Miners (merged mining) and anyone running in Docker.",
    commit: "75dfb1c7",
    files: "14 files changed, 6 commits",
  },
  {
    tag: "v0.23.0",
    date: "2 March 2026",
    state: "past",
    headline: "The Omni token layer arrives",
    plain:
      "The single biggest change in the project's history: TEXITcoin gained a token layer, so assets can live on top of the coin.",
    changes: [
      "Omnilite token layer implemented (the layer Send To Many later extends)",
      "Reward address validation added",
      "Main chain parameters updated",
      "Build fixes",
    ],
    who: "Everyone — this is the layer that computes token balances.",
    commit: "01055803",
    files: "255 files changed",
  },
  {
    tag: "v0.22.0",
    date: "17 May 2025",
    state: "past",
    headline: "The base chain",
    plain:
      "The starting point: TEXITcoin as a coin, before tokens existed.",
    changes: [
      "Bitcoin Core derived base with TEXITcoin chain parameters",
      "Scrypt proof of work and AuxPoW merged mining foundations",
    ],
    who: "Historic — nothing on the network runs this today.",
    commit: "94f8ca5d",
  },
];

const STATE_LABEL: Record<Release["state"], string> = {
  current: "running now",
  past: "superseded",
  next: "next up",
  future: "milestone",
};

function badgeClass(state: Release["state"]) {
  if (state === "current") return "border-up/50 text-up";
  if (state === "next") return "border-primary/50 text-primary";
  if (state === "future") return "border-brass/50 text-brass";
  return "border-border text-muted-foreground";
}

function Answer({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-card/50 p-5">
      <p className="text-mono-label text-brass">{q}</p>
      <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </div>
  );
}

function VersionsPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-sm tracking-tight">
            Honest <span className="text-primary">Money</span>
          </Link>
          <nav className="flex items-center gap-5">
            <Link to="/backport" className="text-mono-label text-brass hover:text-foreground">
              Spec
            </Link>
            <Link to="/patch" className="text-mono-label text-brass hover:text-foreground">
              Patch &amp; build
            </Link>
            <Link to="/monitor" className="text-mono-label text-brass hover:text-foreground">
              Monitor
            </Link>
            <a
              href="https://github.com/blockchainmint1/texitcoin/releases"
              target="_blank"
              rel="noreferrer"
              className="hidden text-mono-label text-muted-foreground hover:text-foreground sm:block"
            >
              Releases
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 pt-16">
        <div className="h-px w-24 ember-rule" />
        <h1 className="mt-6 font-display text-3xl leading-tight text-foreground sm:text-4xl">
          TEXITcoin Core — what changed, version by version
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-muted-foreground">
          Every release of the node software, in plain language: what it changed, which block it
          took effect at, and who had to upgrade. Taken straight from the code history in the{" "}
          <a
            href="https://github.com/blockchainmint1/texitcoin"
            target="_blank"
            rel="noreferrer"
            className="text-brass underline underline-offset-4 hover:text-primary"
          >
            core repository
          </a>
          .
        </p>

        <section className="mt-12 grid gap-4 sm:grid-cols-3">
          <div className="rounded-md border border-up/40 bg-card/50 p-5">
            <p className="text-mono-label text-muted-foreground">Running today</p>
            <p className="mt-2 font-display text-2xl text-up">v0.25.2</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Released 10 June 2026. Same code as the master branch.
            </p>
          </div>
          <div className="rounded-md border border-primary/40 bg-card/50 p-5">
            <p className="text-mono-label text-muted-foreground">Next release</p>
            <p className="mt-2 font-display text-2xl text-primary">v0.26.0</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Send To Many. Code written and proven, waiting on operators.
            </p>
          </div>
          <div className="rounded-md border border-brass/40 bg-card/50 p-5">
            <p className="text-mono-label text-muted-foreground">Milestone</p>
            <p className="mt-2 font-display text-2xl text-brass">v1.0.0</p>
            <p className="mt-1 text-xs text-muted-foreground">
              When bulk transfers are live and every public node matches.
            </p>
          </div>
        </section>

        <section className="mt-16 space-y-5">
          <Answer q="What version are we on now?">
            <p>
              <strong className="text-foreground">v0.25.2</strong>, released 10 June 2026. It is also
              exactly what the master branch holds — the two merge commits on top of the tag add no
              file changes. The live node reports itself as{" "}
              <code className="text-brass">/TexitCoinCore:0.25.2(Omni:0.9.1)/</code>: version 0.25.2
              of the coin, with the 0.9.1 token layer inside it.
            </p>
          </Answer>

          <Answer q="What version is next?">
            <p>
              <strong className="text-foreground">v0.26.0</strong> — the Send To Many release. It is a
              new minor number rather than 0.25.3 because it adds a brand new kind of token
              transaction that every node must understand the same way, which is a bigger deal than a
              bug fix.
            </p>
            <p>
              The code is written, sits on the{" "}
              <code className="text-brass">feature/send-to-many</code> branch, and has already moved
              real tokens to three people in a single transaction on a private test chain. What is
              left is people, not code: other node operators need to run the same build before anyone
              announces the block where bulk sends become real.
            </p>
          </Answer>

          <Answer q="When do we go to v1.0.0?">
            <p>
              1.0.0 is a promise, not a feature. It should land when the network no longer needs a
              coordinated upgrade to do its job — Send To Many activated and in daily use, all four
              seed nodes under your control on the same release, and a published census showing every
              reachable public node upgraded.
            </p>
            <p>
              On the current path that is realistically one to two releases after Send To Many
              activates: ship v0.26.0, let it run on mainnet for a few months with no consensus
              surprises, clean up the seed list and release binaries, then cut v1.0.0. Naming a date
              today would be guessing; naming the conditions means we can all see how close we are.
            </p>
          </Answer>
        </section>

        <section className="mt-20">
          <h2 className="font-display text-2xl text-foreground">Release timeline</h2>
          <p className="mt-2 text-sm text-muted-foreground">Newest first.</p>

          <div className="mt-8 space-y-4">
            {RELEASES.map((r) => (
              <article
                key={r.tag}
                className="rounded-md border border-border bg-card/40 p-6"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display text-xl text-foreground">{r.tag}</h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-mono-label ${badgeClass(r.state)}`}
                  >
                    {STATE_LABEL[r.state]}
                  </span>
                  <span className="text-mono-label text-muted-foreground">{r.date}</span>
                </div>

                <p className="mt-3 text-base text-foreground">{r.headline}</p>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{r.plain}</p>

                <ul className="mt-4 space-y-2">
                  {r.changes.map((c) => (
                    <li key={c} className="flex gap-3 text-sm leading-7 text-muted-foreground">
                      <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-brass" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
                  <p>
                    <span className="text-mono-label text-brass">Who must upgrade — </span>
                    {r.who}
                  </p>
                  {(r.commit || r.files) && (
                    <p className="mt-1">
                      <span className="text-mono-label text-muted-foreground">In the code — </span>
                      {[r.commit, r.files].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-20 rounded-md border border-border bg-card/40 p-6">
          <h2 className="font-display text-xl text-foreground">How we number releases</h2>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
            <li>
              <strong className="text-foreground">Third number (0.25.1 → 0.25.2)</strong> — fixes and
              polish. Safe to upgrade whenever you like.
            </li>
            <li>
              <strong className="text-foreground">Second number (0.25 → 0.26)</strong> — a change to
              the rules every node must agree on. Everyone upgrades, then an activation block is
              announced.
            </li>
            <li>
              <strong className="text-foreground">First number (0 → 1)</strong> — the network is
              considered stable and open. Reserved for the moment above.
            </li>
          </ul>
          <p className="mt-5 text-sm leading-7 text-muted-foreground">
            The two things riding along with the next release are documented here:{" "}
            <Link to="/backport" className="text-brass underline underline-offset-4 hover:text-primary">
              the Send To Many spec
            </Link>{" "}
            and{" "}
            <Link to="/patch" className="text-brass underline underline-offset-4 hover:text-primary">
              the build guide
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
