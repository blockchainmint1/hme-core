import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";

const title = "Smoother Difficulty (LWMA) — TXC Core v0.26.1";
const description =
  "Why TEXITcoin blocks come in lumps, the per-block difficulty fix shipped in v0.26.1 (live at block 364,100), a simulation, and test steps.";

export const Route = createFileRoute("/chains/txc/difficulty")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DifficultyPage,
});

const T = 180; // seconds per block target
const HASHRATE = 19e12; // steady 19 TH/s, as seen on the pool
const TWO32 = 4294967296;

// Seeded random so the chart doesn't jump on every render.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s + 0.5) / 4294967296;
  };
}

type Sim = { diffs: number[]; gaps: number[] };

function simulate(rule: "old" | "lwma", blocks: number, seed: number): Sim {
  const r = rng(seed);
  const start = (HASHRATE * T) / TWO32;
  const diffs: number[] = [];
  const gaps: number[] = [];
  let d = start;
  for (let h = 0; h < blocks; h++) {
    const solve = -Math.log(r()) * ((d * TWO32) / HASHRATE);
    diffs.push(d);
    gaps.push(solve);
    if (rule === "old") {
      if ((h + 1) % 40 === 0) {
        let span = gaps.slice(-40).reduce((a, b) => a + b, 0);
        const target = 40 * T;
        span = Math.min(Math.max(span, target / 4), target * 4);
        d = d * (target / span);
      }
    } else if (h >= 60) {
      // LWMA-1, in difficulty terms: harmonic mean of targets, weighted times.
      const N = 60;
      let t = 0;
      let sumTarget = 0;
      for (let j = 1; j <= N; j++) {
        const i = h - N + j;
        t += Math.min(6 * T, gaps[i] ?? T) * j;
        sumTarget += 1 / (diffs[i] ?? d);
      }
      const k = (N * (N + 1) * T) / 2;
      d = 1 / ((sumTarget / N) * (t / k));
    }
  }
  return { diffs, gaps };
}

function stats(s: Sim) {
  const n = s.diffs.length;
  const mean = s.diffs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(s.diffs.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const avgGap = s.gaps.reduce((a, b) => a + b, 0) / n / 60;
  const long = s.gaps.filter((g) => g > 15 * 60).length;
  return {
    min: Math.min(...s.diffs),
    max: Math.max(...s.diffs),
    swing: (sd / mean) * 100,
    avgGap,
    long,
  };
}

function Chart({ old, lwma }: { old: number[]; lwma: number[] }) {
  const W = 800;
  const H = 220;
  const all = [...old, ...lwma];
  const lo = Math.min(...all) * 0.95;
  const hi = Math.max(...all) * 1.05;
  const path = (arr: number[]) =>
    arr
      .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (arr.length - 1)) * W).toFixed(1)},${(H - ((v - lo) / (hi - lo)) * H).toFixed(1)}`)
      .join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full rounded-md border border-border bg-card/60">
      <path d={path(old)} fill="none" className="stroke-destructive" strokeWidth={1.5} />
      <path d={path(lwma)} fill="none" className="stroke-primary" strokeWidth={2} />
    </svg>
  );
}

function Code({ children }: { children: ReactNode }) {
  return (
    <pre className="mt-4 overflow-x-auto rounded-md border border-border bg-card/60 p-4 text-xs leading-6 text-foreground">
      <code>{children}</code>
    </pre>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-10">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-mono-label text-primary">{n}</span>
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      </div>
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n));

function DifficultyPage() {
  const [seed, setSeed] = useState(7);
  const { old, lwma } = useMemo(
    () => ({ old: simulate("old", 1500, seed), lwma: simulate("lwma", 1500, seed) }),
    [seed],
  );
  const so = stats(old);
  const sl = stats(lwma);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link to="/chains/txc" className="text-mono-label text-brass hover:text-foreground">
        ← Code & releases
      </Link>
      <h1 className="mt-8 text-3xl font-semibold text-foreground">
        Smoother difficulty — ending the 2-hour seesaw
      </h1>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        Shipped in <strong className="text-foreground">v0.26.1</strong>, together with Send To
        Many — both switch on at <strong className="text-foreground">block 364,100</strong>. Confirmed in the code: TEXITcoin targets 3-minute blocks and recalculates difficulty
        only every 40 blocks, using only those 40. Luck alone makes a 40-block set look 15–20% fast
        or slow, and the chain then corrects fully for that luck. That's the seesaw the pool is
        seeing. The fix recalculates a little every block from the last 60 blocks (LWMA, used by
        many proof-of-work coins for this exact problem).
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href="/patches/lwma-difficulty.patch"
          download
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Download lwma-difficulty.patch
        </a>
      </div>

      <Step n="01" title="Side-by-side simulation">
        <p>
          1,500 blocks (about 3 days) with the pool's real steady 19 TH/s and nothing else
          changing. Red is today's 40-block rule; blue is the new per-block rule. Real
          timestamps can't be replayed, because each block's timing depends on the difficulty
          it was mined at, so this replays the same luck through both rules.
        </p>
        <Chart old={old.diffs} lwma={lwma.diffs} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-foreground">
                <th className="py-2" />
                <th className="py-2">Today (40-block)</th>
                <th className="py-2">New (LWMA)</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Difficulty low → high", `${fmt(so.min)} → ${fmt(so.max)}`, `${fmt(sl.min)} → ${fmt(sl.max)}`],
                ["Typical swing", `±${so.swing.toFixed(1)}%`, `±${sl.swing.toFixed(1)}%`],
                ["Average block time", `${so.avgGap.toFixed(2)} min`, `${sl.avgGap.toFixed(2)} min`],
                ["Gaps over 15 minutes", String(so.long), String(sl.long)],
              ].map(([k, a, b]) => (
                <tr key={k} className="border-b border-border/60">
                  <td className="py-2 pr-4 text-foreground">{k}</td>
                  <td className="py-2">{a}</td>
                  <td className="py-2">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={() => setSeed((s) => s + 1)}
          className="rounded-md border border-border px-3 py-1.5 text-xs text-foreground hover:bg-card"
        >
          Try different luck
        </button>
        <p>
          Some long gaps always remain. That part is pure luck in mining and no rule removes it.
          What goes away is long gaps <em>bunching up</em> after every high reset.
        </p>
      </Step>

      <Step n="02" title="What the patch changes">
        <p>Three files, 53 added lines, nothing removed:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <code>src/pow.cpp</code>: the new per-block calculation. From the switch-over block on
            it replaces the 40-block rule. Before that block the old code runs unchanged, so the
            existing chain checks exactly as it does today.
          </li>
          <li>
            <code>src/consensus/params.h</code>: the switch-over height and the 60-block window.
          </li>
          <li>
            <code>src/chainparams.cpp</code>: mainnet switch-over set to a placeholder (999,999,999),
            testnet from genesis, regtest from block 150.
          </li>
        </ul>
        <p>
          No jump at the switch: the new rule starts from the difficulty of the previous 60 blocks.
          Each block's time is capped at 18 minutes, and a backwards timestamp counts as 1 second,
          so faked times can't swing difficulty.
        </p>
      </Step>

      <Step n="03" title="Apply it on node-omni (with Send To Many)">
        <p>
          On node-omni.texitcoin.org via EC2 Instance Connect. This puts it on top of the Send To
          Many branch so v0.26.0 carries both. Paste one block at a time:
        </p>
        <Code>{`cd ~/texitcoin
git checkout feature/send-to-many
wget -O ~/lwma-difficulty.patch "https://core.honest.money/patches/lwma-difficulty.patch?v=$(date +%s)"
patch -p1 --dry-run < ~/lwma-difficulty.patch`}</Code>
        <p>
          That should list three "patching file" lines and nothing about "FAILED". If so:
        </p>
        <Code>{`cd ~/texitcoin
patch -p1 < ~/lwma-difficulty.patch
git commit -am "pow: per-block LWMA difficulty (v0.26.0)"
make -j2`}</Code>
      </Step>

      <Step n="04" title="Prove it on regtest">
        <p>Fresh private test chain, then 250 blocks (the new rule turns on at 150):</p>
        <Code>{`cd ~/texitcoin
./src/texitcoin-cli -regtest -datadir=$HOME/txc-regtest stop
sleep 5
rm -rf ~/txc-regtest/regtest
./src/texitcoind -regtest -datadir=$HOME/txc-regtest -daemon
sleep 5
CLI="./src/texitcoin-cli -regtest -datadir=$HOME/txc-regtest"
$CLI createwallet regtest
ADDR=$($CLI getnewaddress "lwma" "legacy")
$CLI generatetoaddress 250 "$ADDR" > /dev/null
for H in 140 149 150 151 160 200 250; do echo "block $H: $($CLI getblockheader $($CLI getblockhash $H) | grep '"bits"')"; done`}</Code>
        <p>
          Verified 3 October 2026 on node-omni: blocks 140 and 149 both show
          207fffff — the old rule, untouched. From 150 on the number changes on{" "}
          <strong>every</strong> block: 2000b60b at 150, 2000b306 at 151, 200097dc
          at 160, 1f1ed73e at 200. It gets harder because regtest mines instantly,
          which is exactly what the new rule should do. On mainnet, blocks arrive
          at the real 3-minute pace, so difficulty follows the actual hashrate
          instead of fighting it.
        </p>
        <p>
          The regtest node was restarted, so re-run the Send To Many test on the{" "}
          <Link to="/chains/txc/send-to-many" className="text-brass hover:text-foreground">
            patch page
          </Link>{" "}
          too. Both features must work in the same build.
        </p>
      </Step>

      <Step n="05" title="Rollout">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Every TXC node must upgrade before the switch-over block. A node that doesn't will
            reject the new difficulty and split off.
          </li>
          <li>
            The pool needs no changes: yiimp asks the node for the difficulty on every new block.
          </li>
          <li>
            Pick the block only after the peer survey shows the network has upgraded, and announce
            it at least 2 weeks ahead.
          </li>
          <li>ISK is built from the same code, so the same patch should apply. We will confirm that before choosing its own switch-over block.</li>
        </ul>
      </Step>
    </div>
  );
}
