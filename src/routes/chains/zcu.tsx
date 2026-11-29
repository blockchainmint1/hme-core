import { createFileRoute } from "@tanstack/react-router";

const title = "ZCU (ZeroChill) — code, upgrades & servers | HME Core";
const description =
  "ZeroChill network facts, servers and proposed upgrades, paused for full security audit review with no scheduled activation.";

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

const HISTORY: [string, string][] = [
  ["Sept 20, 2026", "Public ZCU connection set up."],
  [
    "Oct 2026",
    "Public connections stopped answering; restarted. Management commands (admin, debug) removed from both public connections.",
  ],
  [
    "Oct 2026",
    "Installers changed to wallet-safe connections by default; outage alerts to Telegram added.",
  ],
  ["Oct 2026", "scan.zerochill.com certificate renewed and auto-renewal fixed."],
  [
    "Nov 29, 2026",
    "Combined candidate built and locally tested, then paused for full audit review. Block 68,920 withdrawn; no live node or pool upgraded.",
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
  ["Difficulty", "40-block interval", "LWMA-1 every block · up to 60 new blocks"],
];

function ZcuPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <p className="text-mono-label text-brass">Network · ZCU</p>
      <h1 className="mt-2 font-display text-4xl text-foreground">ZeroChill (ZCU)</h1>
      <p className="mt-4 text-muted-foreground">
        An Ethereum-style chain secured by merge-mined Scrypt proof-of-work through our pool. Build
        docs live at{" "}
        <a href="https://zerochill.com/build" className="text-primary underline">
          zerochill.com/build
        </a>
        .
      </p>

      <section className="mt-10 rounded-md border border-primary/40 bg-card/50 p-5">
        <p className="text-mono-label text-primary">On hold · audit review</p>
        <h2 className="mt-2 text-xl font-semibold text-foreground">
          Proposed combined upgrade — paused
        </h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          <strong className="text-foreground">No activation is scheduled.</strong>{" "}
          Block 68,920 and the previous Nov 30 estimate are withdrawn. The live chain stays unchanged
          while we review the full ZCU audit and agree on which concerns to address.
        </p>
        <div className="mt-5 overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-xs">
            <thead className="text-mono-label text-brass">
              <tr>
                {["Rule", "Current rules", "Proposed rules · on hold"].map((heading) => (
                  <th key={heading} className="border-b border-border p-3 font-normal">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {UPGRADE_RULES.map(([rule, before, after]) => (
                <tr key={rule}>
                  <td className="p-3 text-foreground">{rule}</td>
                  <td className="break-all p-3 text-muted-foreground">{before}</td>
                  <td className="break-all p-3 text-foreground">{after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          Expected daily issuance stays effectively unchanged at 101,759.9999904 ZCU. Activation
          difficulty starts at one-sixth of the prior block, then adjusts every block. Old
          three-minute intervals stay out of the new LWMA window.
        </p>
        <div className="mt-5 flex flex-wrap gap-4 text-sm">
          <a href="/patches/zcu-mainnet-68920.patch" className="text-primary underline">
            Archived candidate patch · do not deploy
          </a>
          <a href="/install/zcu-build-68920.sh" className="text-primary underline">
            Paused build script
          </a>
          <a
            href="https://github.com/blockchainmint1/zcu-geth/tree/a877cbb27062ff7f42f8336075a911d1dc18ed4b"
            className="text-primary underline"
          >
            Pinned base source
          </a>
        </div>
        <p className="mt-4 text-xs leading-6 text-muted-foreground">
          Local candidate tests passed. The full source audit is now under review; it is not approval
          of this candidate. Peer certificate checks, merged-mining commitments and old networking
          code need priority review before any release or live upgrade.
        </p>
      </section>

      <h2 className="mt-10 text-xl font-semibold text-foreground">Servers</h2>
      <div className="mt-4 divide-y divide-border rounded-md border border-border text-sm">
        {SERVERS.map(([n, r, p]) => (
          <div key={n} className="grid gap-1 p-3 sm:grid-cols-3">
            <span className="text-foreground">{n}</span>
            <span className="text-muted-foreground">{r}</span>
            <span className="text-mono-label text-primary">{p}</span>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-semibold text-foreground">History</h2>
      <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
        {HISTORY.map(([d, t], i) => (
          <li key={i}>
            <span className="text-mono-label text-brass">{d}</span> — {t}
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">Open items</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        <li>
          Review the full audit and agree on fixes before changing code or the live network.
        </li>
        <li>
          Set a new activation height only after audit resolution and real merged-mining tests;
          leave stratum and other coins alone.
        </li>
        <li>
          Review the unchanged 20-block maturity: at 30-second targets it becomes about 10 minutes
          instead of 60. Application confirmation counts need the same review.
        </li>
        <li>Confirm which machine feeds ZCU merged-mining work.</li>
        <li>Move scan.zerochill.com to the mempool server, or keep it where it is.</li>
      </ul>
    </main>
  );
}
