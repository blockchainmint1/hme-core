import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const title = "Privacy — options on the table | TEXITcoin Core";
const description =
  "A working discussion of privacy options for TEXITcoin: what the transparent chain leaks today, wallet and network fixes we can ship cheaply, and an honest assessment of protocol-level privacy.";

export const Route = createFileRoute("/chains/txc/privacy")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains/txc/privacy" }],
  }),
  component: PrivacyPage,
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

function Option({
  name,
  status,
  tone,
  children,
}: {
  name: string;
  status: string;
  tone: "now" | "next" | "maybe" | "no";
  children: ReactNode;
}) {
  const toneClass =
    tone === "now" ? "text-up" : tone === "next" ? "text-primary" : tone === "maybe" ? "text-warn" : "text-destructive";
  return (
    <div className="rounded-md border border-border bg-card/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg text-foreground">{name}</h3>
        <span className={`text-mono-label ${toneClass}`}>{status}</span>
      </div>
      <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </div>
  );
}

function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link to="/chains/txc" className="text-mono-label text-brass hover:text-foreground">
        ← Code & releases
      </Link>
      <p className="mt-10 text-mono-label text-primary">discussion · nothing decided · nothing shipped</p>
      <h1 className="mt-4 text-4xl font-semibold text-foreground">Privacy — options on the table</h1>
      <p className="mt-5 text-base leading-8 text-muted-foreground">
        This page is a working discussion, not a roadmap. TEXITcoin is a transparent chain, like
        Bitcoin: every amount, every address, and every token transfer is publicly readable. That is
        a design property, not an accident, and changing it is the single most consequential kind of
        change we could make. Before deciding anything, we lay out what leaks, what can be fixed
        cheaply, and what the expensive options actually cost.
      </p>

      <div className="mt-8 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
        <div className="bg-card p-5">
          <p className="text-mono-label text-muted-foreground">Wallet + network fixes</p>
          <p className="mt-2 font-display text-2xl text-up">cheap, no release needed</p>
        </div>
        <div className="bg-card p-5">
          <p className="text-mono-label text-muted-foreground">Protocol-level privacy</p>
          <p className="mt-2 font-display text-2xl text-warn">possible, high risk</p>
        </div>
        <div className="bg-card p-5">
          <p className="text-mono-label text-muted-foreground">Decision needed</p>
          <p className="mt-2 font-display text-2xl text-primary">open</p>
        </div>
      </div>

      <Section number="01" title="What the chain exposes today">
        <p>
          Every TXC and Omni token transaction is fully public: sender addresses, receiver addresses,
          amounts, and change. Anyone can run a node or use a block explorer. Anyone can cluster
          addresses by observing which ones are funded together, which is how blockchain analysis
          companies link wallets to identities.
        </p>
        <p>
          Beyond the chain itself, the network leaks too. The computers you connect to see your IP
          address. Your wallet often reuses the same address for many payments, gluing them together.
          Broadcasting a transaction from a home or office IP ties a real-world location to that
          address the moment it appears in the mempool.
        </p>
        <p>
          Omni tokens inherit all of this. Send To Many is, if anything, more revealing than a
          normal send: one transaction loudly announcing that one address paid many recipients.
        </p>
      </Section>

      <Section number="02" title="The cheap tier — wallet and network habits">
        <div className="space-y-3">
          <Option name="Fresh address per receive" status="wallet-side · can ship now" tone="now">
            <p>
              Standard practice on transparent chains. The wallet generates a new address each time
              it asks for a payment, so payments stop chaining back to one identity. This lives
              entirely in wallet software — no consensus change, no release, no coordination.
            </p>
          </Option>
          <Option name="Coin control" status="wallet-side · can ship now" tone="now">
            <p>
              Let the user choose which coins (unspent outputs) to spend, so a payout to a merchant
              does not sweep together coins that reveal how much the wallet holds in total. Also
              standard on mature transparent-chain wallets.
            </p>
          </Option>
          <Option name="Broadcast over Tor or a VPN" status="can document now" tone="now">
            <p>
              The mempool is the leakiest surface: nodes see the transaction before the chain does.
              Broadcasting through Tor removes the IP-to-address link at negligible cost. Guidance
              plus a node configuration option; no consensus change.
            </p>
          </Option>
        </div>
        <p>
          None of these change what the chain records. They shrink the metadata around the chain —
          which is where most real-world de-anonymization actually happens.
        </p>
      </Section>

      <Section number="03" title="The network tier — hiding connections">
        <Option name="Tor as a first-class node option" status="v0.27.0 candidate" tone="next">
          <p>
            A node configuration (and eventually a default) that makes the node accept and make
            connections through Tor, and exposes the RPC and P2P ports as hidden services. Operators
            who want it get network-level privacy for their node; everyone else is unaffected. This
            is also on the resilience list — a Tor hidden-service node removes our dependence on
            Amazon and DNS for reachability.
          </p>
        </Option>
        <Option name="Dandelion-style transaction routing" status="research only" tone="maybe">
          <p>
            Changes how transactions propagate so the first node to see one cannot confidently
            pinpoint the broadcaster. It touches the peer-to-peer relay rules every node runs, which
            means a coordinated upgrade and subtle correctness risks around how transactions race
            through the network. Not worth the complexity at our size; keep it on the shelf.
          </p>
        </Option>
      </Section>

      <Section number="04" title="The mixing tier — CoinJoin">
        <Option name="CoinJoin coordination" status="evaluate as its own project" tone="maybe">
          <p>
            CoinJoin combines many users&rsquo; payments into one transaction so inputs and outputs
            no longer correspond one-to-one. It needs a coordinator (a service that collects
            participants and constructs the joint transaction) and wallet support to sign it
            correctly. No consensus change is required — the chain just sees one bigger transaction.
          </p>
          <p>
            The costs are operational and reputational: a coordinator is infrastructure to run and
            secure, participation adds delay and fees, and exchanges have historically flagged or
            frozen deposits that trace through known mixers. With our current exchange relationships
            still fresh, treating this as a separate, optional project — not a release feature — is
            the honest call.
          </p>
        </Option>
      </Section>

      <Section number="05" title="The protocol tier — what we could change in the chain itself">
        <p>
          These are the options people usually mean by &ldquo;privacy coin features.&rdquo; Each
          changes what every node must understand, which means a coordinated release, permanent
          verification complexity, and a very different conversation with exchanges and regulators.
        </p>
        <div className="space-y-3">
          <Option name="Optional sidechain privacy (MWEB-style)" status="heaviest realistic option" tone="maybe">
            <p>
              Litecoin&rsquo;s approach: a privacy pool attached to the main chain. Funds move in and
              out through peg transactions; inside, amounts and addresses are hidden. It keeps the
              main chain rules untouched, which is why Litecoin survived exchange scrutiny better
              than shielded-only coins. The cost is a second verification system, larger block
              sizes, and real audit work on the cryptography.
            </p>
          </Option>
          <Option name="Shielded pool (Zcash-style)" status="high risk for us" tone="no">
            <p>
              A set of outputs whose values and owners are cryptographically hidden, with spend proofs
              (zero-knowledge proofs) replacing visible signatures. Maximum privacy, but it adds
              heavyweight verification to every node, makes chain analysis of shielded flow
              impossible (which regulators read as a feature of crime, not of users), and is the
              profile that gets coins delisted. We are currently working to get listed, not to look
              like a delisting candidate.
            </p>
          </Option>
          <Option name="One-time group signatures (Lelantus Spark-style)" status="interesting, same risk class" tone="maybe">
            <p>
              Spends are proven to come from some member of a large anonymity set, without revealing
              which. Lighter than full zero-knowledge circuits and keeps transaction sizes moderate,
              but it is still on-chain privacy that changes the meaning of &ldquo;valid
              transaction&rdquo; for every node — same coordinated-upgrade and exchange consequences
              as a shielded pool, milder in degree.
            </p>
          </Option>
        </div>
        <p>
          Our position: none of these belong in a release until there is demonstrated demand from
          users and a settled view from the exchanges we care about. The chain is young, the
          exchange relationships are new, and this is the kind of change that is easy to make and
          impossible to quietly undo.
        </p>
      </Section>

      <Section number="06" title="Working recommendation">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-foreground">Now</strong> — wallet privacy guide: fresh addresses,
            coin control, Tor broadcasting. Cheap, immediate, no release.
          </li>
          <li>
            <strong className="text-foreground">v0.27.0 candidate</strong> — Tor as a first-class
            node option. Doubles as resilience infrastructure.
          </li>
          <li>
            <strong className="text-foreground">Own project, when justified</strong> — CoinJoin
            coordination, kept optional and separate from releases.
          </li>
          <li>
            <strong className="text-foreground">Hold</strong> — protocol-level privacy. Revisit only
            with real user demand and exchange-level clarity. Sidechain-style (MWEB) is the only
            shape we would seriously consider, because it leaves the main chain rules intact.
          </li>
        </ul>
      </Section>

      <div className="mt-12 rounded-md border border-border bg-card/50 p-5 text-sm leading-7 text-muted-foreground">
        <p className="text-mono-label text-brass">Open questions for this discussion</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>How much wallet-side privacy work belongs in our own wallet versus guidance for wallet builders?</li>
          <li>Should Tor exposure be opt-in per node, or default-on for operators who run the Spinner?</li>
          <li>Is there actual user demand for on-chain privacy, or is it an assumed requirement?</li>
          <li>What are the exchanges we care about actually saying about optional-privacy designs?</li>
        </ul>
      </div>
    </main>
  );
}
