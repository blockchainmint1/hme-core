import { createFileRoute } from "@tanstack/react-router";
import { ChainOverview, ChainSection } from "@/components/ChainOverview";
import { ZcuWorkLog } from "@/components/ZcuWorkLog";

const title = "ZeroChill (ZCU) — network, releases & nodes | HME Core";
const description =
  "ZeroChill network rules and status: the audited v1.10.26-zcu-review2 client runs on all five servers without certificates. Work areas, dated log and audit evidence. No economic activation is scheduled.";

export const Route = createFileRoute("/chains/zcu")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains/zcu" }],
  }),
  component: ZcuPage,
});

const SERVERS: [string, string, string][] = [
  ["node1 (AWS)", "Public wallet connection — rpc.zerochill.com", "Keep"],
  ["node-zcu.honest.money (DigitalOcean)", "Public wallet connection", "Keep"],
  ["node2 (AWS)", "Boot / validator", "Keep"],
  ["node3 (AWS)", "Validator; hosts the old scan.zerochill.com explorer we don't run", "Explorer to be retired"],
  ["Mining pool (Yiimp)", "Sole block producer via merged mining", "Keep"],
  ["ZCU mempool explorer", "Our explorer", "Keep"],
];

const UPGRADE_RULES: [string, string, string][] = [
  [
    "Required mining wallet",
    "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
    "0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82",
  ],
  ["Target block spacing", "180 seconds", "30 seconds"],
  ["Reward per block", "212 ZCU", "35.33333333 ZCU"],
  ["Difficulty", "40-block interval", "LWMA-1 every block · 60-block padded startup window"],
];

function ZcuPage() {
  return <main className="mx-auto max-w-6xl px-6 py-12">
    <ChainOverview chain="ZCU" />
    <ChainSection title="Run a public ZCU node">
      <p>The four public connection strings were collected from node1, node2, node3 and node-zcu at their common block <strong className="text-foreground">73,653</strong>. The reviewed non-mining installer uses release v1.10.26-zcu-review2, verifies its exact SHA-256, and needs no certificates or wallet keys.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <a href="/zcu/README.md" className="border border-border p-4 text-foreground transition-colors hover:border-brass"><span className="text-mono-label text-brass">Start here</span><span className="mt-2 block">Public node setup guide</span></a>
        <a href="/zcu/static-nodes.json" className="border border-border p-4 text-foreground transition-colors hover:border-brass"><span className="text-mono-label text-brass">Connection list</span><span className="mt-2 block">Four static nodes · JSON</span></a>
        <a href="/zcu/mainnet-genesis.json" className="border border-border p-4 text-foreground transition-colors hover:border-brass"><span className="text-mono-label text-brass">Chain definition</span><span className="mt-2 block">Mainnet genesis · JSON</span></a>
        <a href="/bootstrap-zcu-node.sh" className="border border-border p-4 text-foreground transition-colors hover:border-brass"><span className="text-mono-label text-brass">Ubuntu 24.04</span><span className="mt-2 block">Reviewed release installer</span></a>
      </div>
      <p>Allow <strong className="text-foreground">31347 TCP and UDP</strong> in the cloud firewall. RPC and WebSocket stay on localhost. Public peer traffic is now open on the four public nodes, with the pool deliberately excluded; the final fresh-server sync test is still pending.</p>
    </ChainSection>
    <ChainSection title="Upgrades & security">
      <h3 className="font-display text-xl text-foreground">Audited client live on all five servers · economics not activated</h3>
      <p>Since 10 December 2026 every ZCU server runs release <a href="https://github.com/blockchainmint1/hme-zcu-geth/releases/tag/v1.10.26-zcu-review2" className="text-brass underline">v1.10.26-zcu-review2</a>, built from protected main at <code className="break-all">a73df0087d8175b743e42a71a3b95533cea1f7fc</code>. The rule changes below are built in but switched off; no activation height is set. Block 68,920 and the former date estimate are withdrawn.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Rule', 'Live mainnet', 'Built in · switched off'].map(label => <th key={label} className="border-b border-border p-3 text-brass">{label}</th>)}</tr></thead><tbody>{UPGRADE_RULES.map(([rule, before, after]) => <tr key={rule} className="border-b border-border"><td className="p-3">{rule}</td><td className="min-w-40 break-all p-3">{before}</td><td className="min-w-40 break-all p-3 text-foreground">{after}</td></tr>)}</tbody></table></div>
      <p>Proposed expected daily issuance is 101,759.9999904 ZCU, effectively unchanged from 101,760. The destination wallet is owner-confirmed but is not yet active. The initial difficulty is one-sixth of the previous block, with a full padded startup window.</p>
      <ul className="list-disc space-y-2 pl-5"><li>Reviewed source removes certificate-gated peering, enforces one merged-mining commitment, bounds extraData and hardens networking and pool work retention.</li><li>Activation and economic parameters require validated per-chain configuration. Unscheduled chains keep legacy rules.</li><li>EC2 rehearsal passed in 563.45 seconds on Ubuntu 24.04: three real Scrypt proofs, certificate-free sync and independently matching tips. Its 14 ZCU reward and 0x…1234 wallet were test-only values, not the proposed mainnet economics.</li><li>The live Yiimp pool switched to the audited client on 10 December and mined block 73,637 straight away. The Ubuntu 24.04 replacement pool remains a separate project.</li></ul>
    </ChainSection>
    <ZcuWorkLog />
    <ChainSection title="Release history & service inventory">
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">10 Dec 2026</strong><p>v1.10.26-zcu-review2 live on node2, node-zcu, node1, node3 and the pool. Certificate-gated peering removed; economics unchanged.</p></div>
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">8–9 Dec 2026</strong><p>Phase 1: master-certificate checks removed on all five servers. Release published and staged with matching fingerprints.</p></div>
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">29 Nov 2026</strong><p>Audit fixes reviewed; source merged through protected PR #2. Local and Ubuntu 24.04 EC2 open-peer rehearsals passed. No tag, release, deployment or activation.</p></div>
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">Oct 2026</strong><p>Wallet-safe public API defaults, notification work and explorer certificate renewal recorded. These are service changes, not the proposed consensus upgrade.</p></div>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">20 Sept 2026</strong><p>Public ZCU wallet connection established.</p></div>
      <details className="border-t border-border pt-5"><summary className="cursor-pointer text-foreground">Server roles · December 2026</summary><div className="mt-4 divide-y divide-border">{SERVERS.map(([name, role]) => <div key={name} className="grid gap-2 py-3 sm:grid-cols-2"><span className="text-foreground">{name}</span><span>{role}</span></div>)}</div><p className="mt-4">Inventory is not a current health check or permission to shut down a server.</p></details>
    </ChainSection>
    <ChainSection title="Resources & next steps">
      <ul className="list-disc space-y-2 pl-5"><li>Finish public peering on node1, node2, node3 and node-zcu; the pool stays excluded. Prove synchronization from a fresh outside server.</li><li>SSH and port 8080 are closed on the three AWS nodes. <a href="https://mempool.zerochill.com" className="text-brass underline">mempool.zerochill.com</a> is the official explorer; the old BlockScout is no longer presented as ours.</li><li>Economic activation (30-second blocks, 35.33333333 ZCU, new wallet): separate audit, pool test, confirmation policy (20 blocks now, about 120 after) and an announced height. No activation is scheduled.</li></ul>
      <div className="flex flex-wrap gap-5"><a href="https://zerochill.com/build" className="text-brass underline">ZeroChill build documentation ↗</a><a href="https://github.com/blockchainmint1/hme-zcu-geth/pull/2" className="text-brass underline">Reviewed source merge ↗</a><a href="/patches/zcu-review3.patch" className="text-brass underline">Reviewed consensus patch</a></div>
      <details className="border-t border-border pt-5"><summary className="cursor-pointer text-foreground">Withdrawn candidate · historical evidence only</summary><p className="mt-3"><a href="/patches/zcu-mainnet-68920.patch" className="text-brass underline">Archived 68,920 patch</a> is superseded. Its <a href="/install/zcu-build-68920.sh" className="text-brass underline">disabled build script</a> must not be used for deployment.</p></details>
    </ChainSection>
  </main>;
}
