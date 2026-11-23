import { createFileRoute } from "@tanstack/react-router";

const title = "How Apps Talk to the Network | HME Core";
const description =
  "Rules for Honest Money apps: when to use the mempool, the token explorer, or a node — so nodes stay fast as we grow.";

export const Route = createFileRoute("/chains/integration")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://core.honest.money/chains/integration" }],
  }),
  component: Integration,
});

const ROWS = [
  ["Coin balance of an address (TXC / ISK)", "Mempool", "Indexed already; one fast lookup"],
  ["Address history, unspent coins (UTXOs)", "Mempool", "Node needs an extra index and is slow at this"],
  ["Is my transaction confirmed? How many confirmations?", "Mempool", "Cached, built for exactly this"],
  ["Current fees, latest block, block height", "Mempool", "Cache 15-60 seconds; never ask the node per user"],
  ["Broadcast a signed coin transaction", "Mempool (falls back to node)", "Mempool relays to the network"],
  ["TSD / token balance of an address", "Token explorer", "Omni state is pre-indexed there"],
  ["Token history, token info, holders", "Token explorer", "Heavy on a node; cheap on the explorer"],
  ["Build or broadcast an Omni (TSD) transaction", "Node — via your own backend", "Only the node can do this"],
  ["Anything else the explorers can't answer", "Node — via your own backend", "Cache the answer"],
] as const;

function Integration() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <p className="text-mono-label text-brass">Developer rules</p>
      <h1 className="mt-2 font-display text-4xl text-foreground">How apps talk to the network</h1>
      <p className="mt-4 text-muted-foreground">
        Nodes are for the network, not for answering every user's question. Ask the cheapest service
        that already knows the answer. A node is the last stop, never the first.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">The three layers</h2>
      <ol className="mt-4 space-y-4 text-muted-foreground">
        <li><strong className="text-foreground">1. Mempool (first choice for coins).</strong> mempool.texitcoin.org and mempool.iskandercoin.com. Balances, history, transaction status, fees, blocks. Built and cached for lots of users.</li>
        <li><strong className="text-foreground">2. Token explorer (first choice for TSD and other tokens).</strong> tokens.texitcoin.org. Token balances, history and token details.</li>
        <li><strong className="text-foreground">3. Node RPC (last resort, server-side only).</strong> Only for work the first two can't do, like creating Omni sends. Called from your app's own server, never from a browser or phone.</li>
      </ol>

      <h2 className="mt-10 text-xl font-semibold text-foreground">Which one do I use?</h2>
      <div className="mt-4 overflow-x-auto rounded-md border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-card text-foreground">
            <tr><th className="p-3">I need…</th><th className="p-3">Ask</th><th className="p-3">Why</th></tr>
          </thead>
          <tbody>
            {ROWS.map(([need, ask, why]) => (
              <tr key={need} className="border-t border-border text-muted-foreground">
                <td className="p-3">{need}</td>
                <td className="p-3 font-medium text-foreground">{ask}</td>
                <td className="p-3">{why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-foreground">Hard rules</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
        <li>Never put a node's RPC login in an app, website or phone. Each app's server gets its own login, and only after review.</li>
        <li>Never call the node once per page view. Cache shared answers (block height, fees) for at least 15 seconds.</li>
        <li>No heavy node commands for users: wallet listings, full scans, full token histories. Use the explorers.</li>
        <li>Never send user traffic to the mining pool's node. It's for mining only.</li>
        <li>Retry slowly: back off on errors and don't hammer the service. Cap retries at 3.</li>
        <li>Lots of lookups? Ask the explorer in batches, not one call per address in a loop.</li>
        <li>Asking for a new node setting (for example, an address index)? Bring the exact commands you need first. Most needs are already covered by the mempool.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">ZCU</h2>
      <p className="mt-4 text-muted-foreground">
        ZCU works like Ethereum. Use the public wallet-safe endpoint and the ZCU explorer for reads.
        Management access stays private on the node and is never exposed to apps.
      </p>
    </main>
  );
}
