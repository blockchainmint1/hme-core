import { createFileRoute } from "@tanstack/react-router";
import { ChainOverview, ChainSection } from "@/components/ChainOverview";

const title = "Iskander (ISK) — network, releases & nodes | HME Core";
const description =
  "Iskander Core v1.1.3: live payout and LWMA rules, latest node reports, release history and future Omni Send To Many work.";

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

const NODES = [
  { name: "node-isk.honest.money", where: "DigitalOcean · 168.144.130.177", version: "1.1.2", seen: "Main RPC (our monitor uses it); public P2P on standard port 25366 since Nov 3, 2026", plan: "Keep (the DO node)" },
  { name: "node1.iskandercoin.com", where: "AWS · 98.94.107.11", version: "1.1.1", seen: "Public seed, block 125,315", plan: "Keep one seed" },
  { name: "node2.iskandercoin.com", where: "AWS · 44.192.2.191", version: "1.1.1", seen: "Public seed, block 125,315", plan: "Retire after re-linking" },
  { name: "rpc.iskandercoin.com", where: "AWS · 44.201.92.162", version: "unknown", seen: "No answer on P2P or HTTPS", plan: "Check on box" },
  { name: "ISK Node [3] AuxPOW (mining)", where: "AWS · private", version: "check on box", seen: "Not visible from outside", plan: "Keep" },
  { name: "isk_mempool_api", where: "AWS · private (m7i.xlarge)", version: "check on box", seen: "Explorer sites run via Cloudflare", plan: "Check, likely shrink" },
];


function IskPage() {
  return <main className="mx-auto max-w-6xl px-6 py-12">
    <ChainOverview chain="ISK" />
    <ChainSection title="Upgrades & security">
      <h3 className="font-display text-xl text-foreground">v1.1.3 · payout + LWMA live</h3>
      <p>Both rules activated at block <strong className="text-foreground">125,544</strong> on 4 November 2026. Later blocks pay the full 312 ISK reward to the wallet listed above; the target remains 180 seconds. Historical blocks retain their original rules.</p>
      <ul className="list-disc space-y-2 pl-5"><li>Difficulty adjusts every block from a 60-block window, rather than jumping every 40 blocks.</li><li>Built-in peers: node1.iskandercoin.com, node2.iskandercoin.com and node-isk.honest.money. A Cloudflare-proxied explorer hostname is not a P2P seed.</li><li>Public Ubuntu 22.04 and 24.04 builds are mining-locked. The pool uses a separate private mining build; never install a public archive on it.</li><li>Omni Send To Many is not part of v1.1.3. It remains future work requiring separate regression and private-chain tests.</li></ul>
      <a href="/patches/isk-v1.1.3.patch" className="text-brass underline underline-offset-4">Canonical v1.1.3 consensus patch</a>
    </ChainSection>
    <ChainSection title="Release history">
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[8rem_1fr]"><strong className="text-foreground">v1.1.3</strong><p>Live at block 125,544 · new payout wallet, LWMA-1 and node-isk seed. Supersedes the earlier 125,444 candidate.</p></div>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]"><strong className="text-foreground">v1.1.2</strong><p>Historical · payout enforcement from block 58,016, optional node authentication and no-key sync fixes. Previous wallet: KLkngxf93xCb89k963NrwwRMDuvxvxCP1D.</p></div>
      <details className="border-t border-border pt-5"><summary className="cursor-pointer text-foreground">Historical fleet inventory · 3 November 2026 · not current health</summary><div className="mt-5 overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr>{['Node', 'Location at survey', 'Version at survey', 'Observation'].map(label => <th key={label} className="border-b border-border p-3 text-brass">{label}</th>)}</tr></thead><tbody>{NODES.map(node => <tr key={node.name} className="border-b border-border"><td className="p-3">{node.name}</td><td className="p-3">{node.where}</td><td className="p-3">{node.version}</td><td className="p-3">{node.seen}</td></tr>)}</tbody></table></div><p className="mt-4">These observations predate the upgrade. Use latest reports above for check-in times, versions and health; historical consolidation suggestions are not shutdown approvals.</p></details>
    </ChainSection>
    <ChainSection title="Resources & next steps"><ul className="list-disc space-y-2 pl-5"><li>Fleet target: two AWS nodes and one DigitalOcean node. Inspect dependencies before retiring anything.</li><li>Prepare a newer mainnet checkpoint and review resilience alongside TXC.</li><li>Port Omni bulk sends only after validating amount checks, recipient limits and importing-node consensus.</li><li>Source and public release assets: <a href="https://github.com/blockchainmint1/iskandercoin/releases" className="text-brass underline">Iskander releases</a>. Mining-capable archives remain private.</li></ul></ChainSection>
  </main>;
}
