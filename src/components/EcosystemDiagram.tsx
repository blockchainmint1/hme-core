import type { ReactNode } from "react";

function Box({ title, lines, tone = "default" }: { title: string; lines: string[]; tone?: "default" | "primary" | "warn" }) {
  const border = tone === "primary" ? "border-primary" : tone === "warn" ? "border-warn" : "border-border";
  return (
    <div className={`rounded-md border ${border} bg-card/60 p-4`}>
      <p className="text-mono-label text-foreground">{title}</p>
      <ul className="mt-2 space-y-1 text-xs leading-5 text-muted-foreground">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

function Arrow({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center py-2 text-mono-label text-brass">
      <span aria-hidden>↓</span>
      <span>{label}</span>
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 md:grid-cols-3">{children}</div>;
}

/** How mining, chains, nodes and apps connect across the Honest Money Ecosystem. */
export function EcosystemDiagram() {
  return (
    <figure aria-label="How the Honest Money chains fit together" className="rounded-lg border border-border p-5">
      <Box
        tone="primary"
        title="TXC Pool (pool.honest.money)"
        lines={["Scrypt miners point here", "Merge-mines all three chains at once", "Private mining builds only — public downloads can't mine"]}
      />
      <Arrow label="one hash, three chains" />
      <Row>
        <Box title="TXC — TEXITcoin" lines={["Bitcoin/Litecoin-style + Omni tokens", "Send To Many, smoother difficulty", "Reward locked to our address"]} />
        <Box title="ISK — Iskander" lines={["Same family as TXC (path 969696)", "Omni included, upgrade planned", "Reward locked to our address"]} />
        <Box title="ZCU — ZeroChill" lines={["EVM chain (Ethereum-style)", "Merge-mined Scrypt proof-of-work", "Wallet-safe connections only"]} />
      </Row>
      <Arrow label="blocks shared between our nodes" />
      <Row>
        <Box title="TXC nodes" lines={["node1 / node2 / node3, node-txc (main RPC)", "Pionex node (locked to their IPs)", "node-mempool, node-omni (build box)"]} />
        <Box title="ISK nodes" lines={["Mining node [3] (private)", "RPC node [1]", "Target: 2 on AWS + 1 on DigitalOcean"]} />
        <Box title="ZCU nodes" lines={["rpc.zerochill.com (AWS)", "node-zcu.honest.money (DO)", "Explorer node + boot node"]} />
      </Row>
      <Arrow label="apps read and send through RPC" />
      <Row>
        <Box title="Explorers" lines={["tokens.texitcoin.org", "Mempool explorers", "scan.zerochill.com"]} />
        <Box title="Wallets & exchanges" lines={["TXC Web Wallet", "Pionex, XT and partners", "Spinner installs partner nodes"]} />
        <Box tone="warn" title="HME Core (this site)" lines={["Monitor polls every 15 min", "Telegram alerts after 2 failed checks", "Release downloads + docs"]} />
      </Row>
      <figcaption className="mt-4 text-xs text-muted-foreground">
        Simplified view. Server counts reflect the current consolidation plan.
      </figcaption>
    </figure>
  );
}
