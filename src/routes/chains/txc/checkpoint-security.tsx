import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const title = "Checkpoint Security — TEXITcoin Core v0.26.0";
const description =
  "How higher-work chain reorganizations work on TEXITcoin, why they cannot redirect pool rewards, and how checkpoints can limit deep history rewrites.";

export const Route = createFileRoute("/chains/txc/checkpoint-security")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains/txc/checkpoint-security" }],
  }),
  component: CheckpointSecurityPage,
});

function Section({ number, title: sectionTitle, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-10">
      <div className="flex items-baseline gap-3">
        <span className="text-mono-label text-primary">{number}</span>
        <h2 className="text-xl font-semibold text-foreground">{sectionTitle}</h2>
      </div>
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}

function CheckpointSecurityPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link to="/chains/txc" className="text-mono-label text-brass hover:text-foreground">← Code & releases</Link>
      <p className="mt-10 text-mono-label text-primary">v0.26.1 · chain security · shipped</p>
      <h1 className="mt-4 text-4xl font-semibold text-foreground">Checkpoint security — limiting deep chain rewrites</h1>
      <p className="mt-5 text-base leading-8 text-muted-foreground">
        TEXITcoin nodes follow the valid chain with the most accumulated proof of work. That rule
        lets independent nodes agree without a central referee. It also means a sufficiently strong
        miner can replace recent valid history. Checkpoints can put a hard boundary under older,
        settled history without changing who is allowed to mine.
      </p>

      <div className="mt-8 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
        <div className="bg-card p-5"><p className="text-mono-label text-muted-foreground">Reward theft</p><p className="mt-2 font-display text-2xl text-up">blocked</p></div>
        <div className="bg-card p-5"><p className="text-mono-label text-muted-foreground">Recent reorg</p><p className="mt-2 font-display text-2xl text-warn">possible</p></div>
        <div className="bg-card p-5"><p className="text-mono-label text-muted-foreground">Checkpoint patch</p><p className="mt-2 font-display text-2xl text-up">tested ✓</p></div>
      </div>

      <Section number="01" title="A modified reward rule cannot steal the coins">
        <p>
          An attacker can change their own software, but they cannot change the rules enforced by
          everyone else. Honest nodes independently inspect every block and reject one whose reward
          pays any address other than the pool-controlled address.
        </p>
        <p>
          Hashpower does not make an invalid block valid. A miner producing wrong-address rewards
          creates a private fork that only their modified nodes recognize. The real risk begins only
          when their alternative blocks remain fully valid under TEXITcoin’s existing rules.
        </p>
      </Section>

      <Section number="02" title="What a higher-work private chain can do">
        <p>
          A miner can quietly build a different sequence of valid blocks. If that branch later has
          more accumulated work than the public branch, ordinary nodes switch to it automatically.
          Blocks removed by that switch are a chain reorganization, or reorg.
        </p>
        <p>
          That can reverse the attacker’s recent payment to an exchange, delay selected transactions,
          or create disruption. It still cannot redirect block rewards: every accepted replacement
          block must obey the same pool-address rule.
        </p>
      </Section>

      <Section number="03" title="Re-mining the whole chain is not the practical attack">
        <p>
          Reaching the same block height is not enough. The alternative must exceed the public
          chain’s accumulated proof of work while the public chain continues growing. Rebuilding from
          genesis means reproducing years of work, not merely creating the same number of blocks.
        </p>
        <p>
          Attackers therefore normally branch from a recent block. With more than half of active
          hashpower they can gain on the public chain; with less, catching up becomes less likely as
          confirmations accumulate. The realistic concern is recent payments and short reorgs, not
          silently recreating TEXITcoin’s entire history overnight.
        </p>
      </Section>

      <Section number="04" title="What checkpoints add">
        <p>
          A hard-coded checkpoint records a known block height and hash in a release. A node then
          refuses any competing history that does not contain that exact block. This makes history at
          and before the checkpoint final for nodes running that release.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>It blocks deep rewrites and alternate histories starting before the checkpoint.</li>
          <li>It protects new nodes while they download and verify older history.</li>
          <li>It does not stop a recent reorg after the checkpoint or replace confirmation policies.</li>
          <li>Every checkpoint must be selected from a widely agreed, deeply buried block.</li>
        </ul>
      </Section>

      <Section number="05" title="What shipped in v0.26.1">
        <p>
          Add one recent, deeply confirmed mainnet checkpoint to the normal checkpoint table and test
          that the release accepts the canonical chain while rejecting a mismatched block at that
          height. The exact height and hash are intentionally not chosen yet.
        </p>
        <p>
          Before shipping, confirm the block independently from multiple owned nodes, publish the
          chosen height and hash with the release notes, and keep exchange confirmation requirements
          unchanged. Checkpoints reduce the blast radius; they do not make majority-hash attacks
          impossible.
        </p>
      </Section>

      <Section number="06" title="Regtest result — October 3, 2026">
        <p>
          Verified on node-omni using the combined build that also carries Send To Many and the
          smoother difficulty rule. A checkpoint was added at test-chain block 20, the node was
          restarted on the patched binary, and a rewrite of history below the checkpoint was
          attempted.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The patched node restarted and accepted the existing 104-block chain unchanged.</li>
          <li>
            The rewrite attempt was refused: <code className="text-foreground">bad-fork-prior-to-checkpoint</code> —
            “forked chain older than last checkpoint (height 15)”.
          </li>
          <li>No new blocks could be mined on the rewritten branch; the canonical chain was restored intact.</li>
        </ul>
        <p>
          Conclusion: the existing checkpoint mechanism works as designed. The v0.26.0 change is only
          a new entry in the checkpoint table — no new consensus logic is required.
        </p>
      </Section>

      <section className="border-t border-border pt-10">
        <p className="text-mono-label text-primary">Current recommendation</p>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          There is no sign of an active reorg attack today. Finish the peer survey, add reorg alerts
          to monitoring, and include a reviewed checkpoint in a coordinated release rather than
          treating it as an emergency patch.
        </p>
      </section>
    </main>
  );
}
