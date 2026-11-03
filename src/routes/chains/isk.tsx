import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

const title = "ISK (Iskander) — code changes & network upgrades | HME Core";
const description =
  "Tracking page for the Iskander (ISK) core: current chain facts, past upgrades, and the planned payout-address, difficulty and Send To Many upgrade.";

export const Route = createFileRoute("/chains/isk")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains/isk" }],
  }),
  component: IskPage,
});

function Section({ number, title: t, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-10">
      <div className="flex items-baseline gap-3">
        <span className="text-mono-label text-primary">{number}</span>
        <h2 className="text-xl font-semibold text-foreground">{t}</h2>
      </div>
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}

const FACTS: [string, string][] = [
  ["Source", "github.com/blockchainmint1/iskandercoin (master @ 91e9fe7)"],
  ["Client version", "Iskander Core 1.1.2"],
  ["Code base", "Litecoin-style core with Omni layer 2 included"],
  ["Block target", "3 minutes"],
  ["Difficulty retarget", "Every 120 minutes (40 blocks) — old-style window, not LWMA"],
  ["Halving interval", "695,662 blocks"],
  ["P2P port", "25366 (testnet 35366, regtest 45366)"],
  ["Address prefix", "K… (bech32: isk)"],
  ["Required payout address (today)", "KLkngxf93xCb89k963NrwwRMDuvxvxCP1D — enforced since block 58,016"],
  ["Latest checkpoint", "Block 9,500"],
  ["Send To Many", "Not present"],
];

const UPGRADES: [string, string, string][] = [
  ["v1.1.2", "Block 58,016", "Required payout address enforced; optional node-auth; fix letting no-key nodes keep syncing."],
  ["Planned", "Block TBD", "New payout address, LWMA difficulty smoothing, Send To Many — one release, one activation block."],
];

function IskPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <p className="text-mono-label text-brass">Network · ISK</p>
      <h1 className="mt-2 font-display text-4xl text-foreground">Iskander (ISK)</h1>
      <p className="mt-4 text-muted-foreground">
        Everything about the ISK core in one place: what's live, what changed, and what's next. ISK works like TXC
        but uses wallet path 969696 instead of 696969.
      </p>

      <Section number="01" title="Chain facts (read from the code)">
        <dl className="divide-y divide-border rounded-md border border-border">
          {FACTS.map(([k, v]) => (
            <div key={k} className="grid gap-1 p-3 sm:grid-cols-3">
              <dt className="text-mono-label text-brass">{k}</dt>
              <dd className="break-all text-foreground sm:col-span-2">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section number="02" title="Upgrade history">
        <div className="divide-y divide-border rounded-md border border-border">
          {UPGRADES.map(([v, h, d]) => (
            <div key={v} className="grid gap-1 p-3 sm:grid-cols-4">
              <span className="font-semibold text-foreground">{v}</span>
              <span className="text-mono-label text-primary">{h}</span>
              <span className="sm:col-span-2">{d}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section number="03" title="Next upgrade — plan">
        <ol className="list-decimal space-y-3 pl-5">
          <li>
            <strong className="text-foreground">Payout address change.</strong> Switch the required payout address
            to <span className="break-all text-foreground">KLajK41L4iswXWwP3YckFePYRnxWNKCdtc</span> at the activation
            block. Blocks before that keep the old address, so history stays valid.
          </li>
          <li>
            <strong className="text-foreground">Smoother difficulty (LWMA).</strong> Same approach we shipped for TXC:
            adjust every block from recent block times instead of every 40 blocks. Tuned for ISK's 3-minute target.
          </li>
          <li>
            <strong className="text-foreground">Send To Many.</strong> Port the TXC Omni bulk-send code (type 7) to
            ISK and test it on a private test chain first.
          </li>
          <li>
            <strong className="text-foreground">Pick activation block</strong> ~2 days out, build Ubuntu 22.04 and
            24.04 downloads, upgrade our nodes and the mining pool before it hits.
          </li>
        </ol>
        <p>
          Confirmed: we run every ISK node and all mining (our pool only), and we hold the keys for the new payout
          address. Fleet target: 2 nodes on AWS + 1 on DigitalOcean.
        </p>
      </Section>
    </main>
  );
}
