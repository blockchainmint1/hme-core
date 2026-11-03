import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { IskNodeReports } from "@/components/isk-node-reports";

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

const NODES = [
  { name: "node-isk.honest.money", where: "DigitalOcean · 168.144.130.177", version: "1.1.2", seen: "Main RPC (our monitor uses it); public P2P on standard port 25366 since Nov 3, 2026", plan: "Keep (the DO node)" },
  { name: "node1.iskandercoin.com", where: "AWS · 98.94.107.11", version: "1.1.1", seen: "Public seed, block 125,315", plan: "Keep one seed" },
  { name: "node2.iskandercoin.com", where: "AWS · 44.192.2.191", version: "1.1.1", seen: "Public seed, block 125,315", plan: "Retire after re-linking" },
  { name: "rpc.iskandercoin.com", where: "AWS · 44.201.92.162", version: "unknown", seen: "No answer on P2P or HTTPS", plan: "Check on box" },
  { name: "ISK Node [3] AuxPOW (mining)", where: "AWS · private", version: "check on box", seen: "Not visible from outside", plan: "Keep" },
  { name: "isk_mempool_api", where: "AWS · private (m7i.xlarge)", version: "check on box", seen: "Explorer sites run via Cloudflare", plan: "Check, likely shrink" },
];

const UPGRADES: [string, string, string][] = [
  ["v1.1.2", "Block 58,016", "Required payout address enforced; optional node-auth; fix letting no-key nodes keep syncing."],
  ["v1.1.3 planned", "Block 125,544", "New payout address and LWMA difficulty smoothing; postponed 100 blocks, not installed or released. Send To Many deferred."],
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

      <Section number="00" title="ISK nodes — latest reports">
        <IskNodeReports />
      </Section>

      <details className="border-t border-border py-6">
        <summary className="cursor-pointer font-semibold text-foreground">Historical network scan — 3 Nov 2026 12:57 UTC (before upgrades)</summary>
      <Section number="" title="Morning scan — historical, not current status">
        <p>
          Scanned from outside plus the main ISK node's own connection list. Tip at the time: block 125,315.
        </p>
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-xs">
            <thead className="text-mono-label text-brass">
              <tr>
                {["Node", "Where", "Version", "Seen as", "Plan"].map((h) => (
                  <th key={h} className="border-b border-border p-3 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {NODES.map((n) => (
                <tr key={n.name}>
                  <td className="p-3 text-foreground">{n.name}</td>
                  <td className="p-3">{n.where}</td>
                  <td className="p-3">{n.version}</td>
                  <td className="p-3">{n.seen}</td>
                  <td className="p-3 text-primary">{n.plan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Only <strong className="text-foreground">2 ISK nodes accept public connections</strong>: the two seed nodes. No
            outside nodes were found — it's all ours.
          </li>
          <li>The two seeds are still on 1.1.1; the main RPC node is on 1.1.2. Everyone is on the same chain.</li>
          <li>
            The main RPC node only has 2 connections (both seeds). If both seeds go down at once, it's cut off — the
            upgrade should give the keepers direct links to each other.
          </li>
          <li>
            Mining node [3] and isk_mempool_api are private and not visible from outside; their versions need a check
            on the box.
          </li>
          <li>
            Four addresses in the monitor's auto-found list (Linode and Modat) are internet scanners, not ISK nodes.
          </li>
        </ul>
      </Section>
      </details>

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
            <strong className="text-foreground">Selected activation block: 125,544.</strong> Build Ubuntu 22.04 and
            24.04 downloads and upgrade every node and the mining pool before it hits; postpone if rollout cannot finish safely.
          </li>
        </ol>
        <p>
          Confirmed: we run every ISK node and all mining (our pool only), and we hold the keys for the new payout
          address. Fleet target: 2 nodes on AWS + 1 on DigitalOcean.
        </p>
      </Section>

      <Section number="04" title="Upgrade 1 — v1.1.3: payout address + smoother difficulty (planning)">
        <p>
          <strong className="text-foreground">Status: postponed 100 blocks; not installed or released.</strong> Bobby moved
          both changes to block 125,544. The previous 125,444 build passed the final tests, including 151 private blocks;
          it must not be installed for the revised activation. The updated build still needs rebuilding and testing.
        </p>
        <p>
          The existing private mining archive was built on Ubuntu 24.04. Ubuntu 22.04 compatibility has not been verified;
          check each target machine and prepare matching builds before installation. Mining-capable archives stay private.
          GitHub requires a pull request; the earlier publication scripts contain the superseded block and must not be run.
        </p>
        <a
          href="/patches/isk-v1.1.3.patch"
          className="inline-block rounded-md border border-primary px-4 py-2 text-mono-label text-primary hover:bg-primary/10"
        >
          Download isk-v1.1.3.patch
        </a>
        <h3 className="pt-2 font-semibold text-foreground">What it changes (4 files, 64 lines)</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>Adds a third payout address, KLajK41L4iswXWwP3YckFePYRnxWNKCdtc, that takes over at one chosen block.</li>
          <li>Blocks before that block still must pay the current address — history stays valid.</li>
          <li>The existing "whole reward must go to our address" check carries over unchanged.</li>
          <li>
            Built-in node list: node1.iskandercoin.com, node2.iskandercoin.com, node-isk.honest.money (nothing else was
            in there). A mempool node will be added once it has its own node address.
          </li>
          <li>
            Smoother difficulty (LWMA, same as TXC v0.26.1): adjusts every block from the last 60 blocks, aiming for 3
            minutes, with a cap so one fake timestamp can't crash difficulty. Switches on at the same block as the new
            payout address; before it, the old 40-block rule is untouched.
          </li>
          <li>Test network is untouched; the private practice chain switches at block 150 for testing.</li>
          <li>Address checked: valid ISK "K" address with a correct checksum.</li>
        </ul>
        <h3 className="pt-2 font-semibold text-foreground">Good to know</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            The pool needs no settings change: the ISK node itself writes the required address into every block
            template, whatever address the pool sends.
          </li>
          <li>
            Every ISK node must run the new version before the switch-over block. A node left behind will reject blocks
            paying the new address and get stuck.
          </li>
        </ul>
        <h3 className="pt-2 font-semibold text-foreground">Decisions to make</h3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Decided: v1.1.3 = payout address + smoother difficulty. Send To Many and a fresh checkpoint come later.</li>
          <li>Selected switch-over block: 125,544 for payout and LWMA. Postpone if all nodes and the pool cannot be upgraded in time.</li>
          <li>Version number: 1.1.3.</li>
        </ol>
        <h3 className="pt-2 font-semibold text-foreground">Steps once decided</h3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Apply the patch on a build box, test on a private chain that the old address is refused after the switch.</li>
          <li>Set the real block, push to blockchainmint1/iskandercoin, tag the release (GitHub token pasted, not saved).</li>
          <li>Build public (non-mining) and private mining downloads for Ubuntu 22.04 and 24.04.</li>
          <li>Upgrade the mining node and the other keeper nodes, then confirm the first block after the switch pays the new address.</li>
        </ol>
      </Section>
    </main>
  );
}
