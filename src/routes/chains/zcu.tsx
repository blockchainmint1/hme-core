import { createFileRoute } from "@tanstack/react-router";

const title = "ZCU (ZeroChill) — code, upgrades & servers | HME Core";
const description =
  "Tracking page for the ZeroChill (ZCU) EVM chain: servers, security lockdown history, and the consolidation plan.";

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
  ["zcu-node3 (AWS)", "Explorer scan.zerochill.com + its database", "Keep (certificate fixed, renews automatically)"],
  ["zcu-node2 (AWS)", "Boot / validator, no public role found", "Retirement candidate after peer check"],
];

const HISTORY: [string, string][] = [
  ["Sept 20, 2026", "Public ZCU connection set up."],
  ["Oct 2026", "Public connections stopped answering; restarted. Management commands (admin, debug) removed from both public connections."],
  ["Oct 2026", "Installers changed to wallet-safe connections by default; outage alerts to Telegram added."],
  ["Oct 2026", "scan.zerochill.com certificate renewed and auto-renewal fixed."],
];

function ZcuPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <p className="text-mono-label text-brass">Network · ZCU</p>
      <h1 className="mt-2 font-display text-4xl text-foreground">ZeroChill (ZCU)</h1>
      <p className="mt-4 text-muted-foreground">
        An Ethereum-style chain secured by merge-mined Scrypt proof-of-work through our pool. Build docs live at
        zerochill.com/build.
      </p>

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
        <li>Decide the official ZCU source code (two copies exist).</li>
        <li>Confirm which machine feeds ZCU merged-mining work.</li>
        <li>Move scan.zerochill.com to the mempool server, or keep it where it is.</li>
      </ul>
    </main>
  );
}
