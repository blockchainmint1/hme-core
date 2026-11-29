import { createFileRoute, Link } from "@tanstack/react-router";
import { EcosystemDiagram } from "@/components/EcosystemDiagram";

const title = "Chains — TXC, ISK & ZCU | HME Core";
const description =
  "One place for every Honest Money chain: TEXITcoin, Iskander and ZeroChill code, upgrades, nodes, and how they fit together.";

export const Route = createFileRoute("/chains/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains" }],
  }),
  component: ChainsIndex,
});

const CARDS = [
  {
    to: "/chains/txc",
    name: "TXC — TEXITcoin",
    note: "v0.26.1 live. Send To Many, smoother difficulty, checkpoint security.",
  },
  {
    to: "/chains/isk",
    name: "ISK — Iskander",
    note: "v1.1.2. Upgrade planned: new payout address, smoother difficulty, Send To Many.",
  },
  {
    to: "/chains/zcu",
    name: "ZCU — ZeroChill",
    note: "Proposed mining wallet, 30-second targets and LWMA upgrade paused for full audit review. No activation scheduled.",
  },
] as const;

function ChainsIndex() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <p className="text-mono-label text-brass">Honest Money Ecosystem</p>
      <h1 className="mt-2 font-display text-4xl text-foreground">Chains</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Every chain we run, with its code changes, network upgrades and servers in full detail.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {CARDS.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="rounded-md border border-border bg-card/50 p-5 hover:border-primary"
          >
            <h2 className="font-display text-lg text-foreground">{c.name}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{c.note}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Building an app? Read{" "}
        <Link to="/chains/integration" className="text-primary underline">
          how apps talk to the network
        </Link>{" "}
        first.
      </p>
      <h2 className="mt-12 text-xl font-semibold text-foreground">How it all fits together</h2>
      <div className="mt-4">
        <EcosystemDiagram />
      </div>
    </main>
  );
}
