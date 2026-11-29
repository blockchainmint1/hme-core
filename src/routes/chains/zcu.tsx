import { createFileRoute } from "@tanstack/react-router";
import { ChainOverview, ChainSection } from "@/components/ChainOverview";
import { ZcuWorkLog } from "@/components/ZcuWorkLog";

const title = "ZeroChill (ZCU) — network, releases & nodes | HME Core";
const description =
  "ZeroChill network rules, seven upgrade work areas, dated progress log, audit evidence and remaining release gates. No mainnet activation is scheduled.";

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
  ["zcu-node1 (AWS)", "Public wallet connection — rpc.zerochill.com", "Keep"],
  ["node-zcu.honest.money (DigitalOcean)", "Public wallet connection", "Keep"],
  [
    "zcu-node3 (AWS)",
    "Explorer scan.zerochill.com + its database",
    "Keep (certificate fixed, renews automatically)",
  ],
  [
    "zcu-node2 (AWS)",
    "Boot / validator, no public role found",
    "Retirement candidate after peer check",
  ],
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
    <ChainSection title="Upgrades & security">
      <h3 className="font-display text-xl text-foreground">Reviewed source merged · no activation scheduled</h3>
      <p>The reviewed source is on protected main at <code className="break-all">a73df0087d8175b743e42a71a3b95533cea1f7fc</code>. This is source preparation, not a published release or live-chain upgrade. Block 68,920 and the former date estimate are withdrawn.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Rule', 'Live mainnet', 'Reviewed proposal · not live'].map(label => <th key={label} className="border-b border-border p-3 text-brass">{label}</th>)}</tr></thead><tbody>{UPGRADE_RULES.map(([rule, before, after]) => <tr key={rule} className="border-b border-border"><td className="p-3">{rule}</td><td className="min-w-40 break-all p-3">{before}</td><td className="min-w-40 break-all p-3 text-foreground">{after}</td></tr>)}</tbody></table></div>
      <p>Proposed expected daily issuance is 101,759.9999904 ZCU, effectively unchanged from 101,760. The destination wallet is owner-confirmed but is not yet active. The initial difficulty is one-sixth of the previous block, with a full padded startup window.</p>
      <ul className="list-disc space-y-2 pl-5"><li>Reviewed source removes certificate-gated peering, enforces one merged-mining commitment, bounds extraData and hardens networking and pool work retention.</li><li>Activation and economic parameters require validated per-chain configuration. Unscheduled chains keep legacy rules.</li><li>EC2 rehearsal passed in 563.45 seconds on Ubuntu 24.04: three real Scrypt proofs, certificate-free sync and independently matching tips. Its 14 ZCU reward and 0x…1234 wallet were test-only values, not the proposed mainnet economics.</li><li>Actual Yiimp testing remains held until HME Pool is ready. Current pool: Ubuntu 22.04; replacement target: Ubuntu 24.04. No production stratum changes are authorized.</li></ul>
    </ChainSection>
    <ZcuWorkLog />
    <ChainSection title="Release history & service inventory">
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">29 Nov 2026</strong><p>Audit fixes reviewed; source merged through protected PR #2. Local and Ubuntu 24.04 EC2 open-peer rehearsals passed. No tag, release, deployment or activation.</p></div>
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">Oct 2026</strong><p>Wallet-safe public API defaults, notification work and explorer certificate renewal recorded. These are service changes, not the proposed consensus upgrade.</p></div>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]"><strong className="text-foreground">20 Sept 2026</strong><p>Public ZCU wallet connection established.</p></div>
      <details className="border-t border-border pt-5"><summary className="cursor-pointer text-foreground">Historical server roles · October inventory · recheck before consolidation</summary><div className="mt-4 divide-y divide-border">{SERVERS.map(([name, role]) => <div key={name} className="grid gap-2 py-3 sm:grid-cols-2"><span className="text-foreground">{name}</span><span>{role}</span></div>)}</div><p className="mt-4">Inventory is not a current health check or permission to shut down a server.</p></details>
    </ChainSection>
    <ChainSection title="Resources & next steps">
      <ul className="list-disc space-y-2 pl-5"><li>Check replacement-pool files and readiness before an isolated actual Yiimp rehearsal.</li><li>Coordinate confirmation policy: 20 blocks at the current cadence, approximately 120 after the proposed change. Raising it early creates roughly a six-hour wait.</li><li>Rehearse the reviewed binary and amended genesis configuration across every node; reproduce release builds and obtain final release sign-off.</li><li>Choose activation only after fleet readiness. No activation is scheduled.</li></ul>
      <div className="flex flex-wrap gap-5"><a href="https://zerochill.com/build" className="text-brass underline">ZeroChill build documentation ↗</a><a href="https://github.com/blockchainmint1/hme-zcu-geth/pull/2" className="text-brass underline">Reviewed source merge ↗</a><a href="/patches/zcu-review3.patch" className="text-brass underline">Reviewed consensus patch</a></div>
      <details className="border-t border-border pt-5"><summary className="cursor-pointer text-foreground">Withdrawn candidate · historical evidence only</summary><p className="mt-3"><a href="/patches/zcu-mainnet-68920.patch" className="text-brass underline">Archived 68,920 patch</a> is superseded. Its <a href="/install/zcu-build-68920.sh" className="text-brass underline">disabled build script</a> must not be used for deployment.</p></details>
    </ChainSection>
  </main>;
}
