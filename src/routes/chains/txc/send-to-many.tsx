import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const Route = createFileRoute("/chains/txc/send-to-many")({
  head: () => ({
    meta: [
      { title: "Send To Many — Patch & Build Guide | TXC Core" },
      {
        name: "description",
        content:
          "Download the ready-to-apply patch that adds Omni Send To Many bulk token transfers to TEXITcoin Core, plus the public build and test guide.",
      },
      { property: "og:title", content: "Send To Many Patch | TXC Core" },
      {
        property: "og:description",
        content:
          "One patch, 16 files: payload encoder, parser, consensus, activation gate, omni_sendtomany RPC.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PatchPage,
});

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
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

const FILES: Array<[string, string]> = [
  ["createpayload.h / .cpp", "CreatePayload_SendToMany — type 7 encoder"],
  ["omnicore.h", "MSC_TYPE_SEND_TO_MANY = 7, PKT_ERROR_SEND_MANY = -86000"],
  ["tx.h / tx.cpp", "interpret_SendToMany, logicMath_SendToMany, STM address map"],
  ["omnicore.cpp", "addValidStmAddress hook in the output-scanning loop"],
  ["rules.h / rules.cpp", "FEATURE_SEND_TO_MANY = 19 + activation gate"],
  ["rpcvalues.h / .cpp", "ParseStmOutputIndex"],
  ["rpcrequirements.h / .cpp", "RequireBoundedStmReceiverNumber"],
  ["wallettxbuilder.h / .cpp", "multi-receiver WalletTxBuilder + GetDryPayloadOutputCount"],
  ["rpcpayload.cpp", "omni_createpayload_sendtomany"],
  ["rpctx.cpp", "omni_sendtomany"],
];

function PatchPage() {
  return (
    <div>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link to="/chains/txc" className="text-mono-label text-brass hover:text-foreground">
          ← Code & releases
        </Link>

        <h1 className="mt-8 text-3xl font-semibold text-foreground">
          Send To Many — the patch and how to build it
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          This page is the public build log for the current network upgrade: the actual
          patch, what it changes, and the exact steps to compile and test it yourself.
          Generated against <code>blockchainmint1/texitcoin@master</code>. 16 files, all
          inside <code>src/omnicore/</code>. Nothing outside Omni is touched, and the
          feature stays inert on mainnet until a feature-19 activation is broadcast.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/patches/stm-amount-fix-v0.26.2.patch"
            download
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Download v0.26.2 security fix
          </a>
          <Link
            to="/canary"
            className="rounded-md border border-border px-4 py-2 text-sm text-foreground hover:bg-card"
          >
            Node canary
          </Link>
        </div>

        <aside className="mt-10 rounded-lg border border-primary/40 bg-card/70 p-5">
          <p className="text-mono-label text-primary">For wallet &amp; explorer developers</p>
          <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">
            <p>
              If you list or send Omni transactions, one rule matters above everything else on
              this page: <span className="font-medium text-foreground">in a Send To Many, the
              receivers live in the transaction outputs, not in the OP_RETURN payload.</span>{" "}
              The payload only carries 1-byte output indexes plus 8-byte amounts (9 bytes per
              receiver). To show each receiver's history, look up that output index in the
              funding transaction's outputs — do not try to parse addresses out of the payload.
            </p>
            <p>
              RPCs: <code className="text-brass">omni_sendtomany</code> (addresses in,{" "}
              dust outputs + payload out) and{" "}
              <code className="text-brass">omni_createpayload_sendtomany</code> (output indexes
              in, raw payload out). Wallet-scoped RPCs — they don't show in a plain{" "}
              <code>help</code>. With a single 80-byte OP_RETURN output, a send fits 7
              receivers (9 + 9n ≤ 80); the protocol itself caps at 255 per packet and chains
              across multiple OP_RETURN outputs. Errors come back in the -86000 band.
            </p>
          </div>
        </aside>

        <section className="mt-12 border-t border-border py-10">
          <p className="text-mono-label text-primary">Why this is a backport</p>
          <h2 className="mt-3 text-xl font-semibold text-foreground">New Omni capability, preserved modern core</h2>
          <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
            <p>
              Send To Many comes from Omni Core v0.12.0.1, which sits on an older Bitcoin Core
              base. TEXITcoin already runs on the newer 0.25.2 base, so replacing the whole Omni
              tree would move the project backwards. Instead, we carried transaction type 7 into
              the current tree and adapted its parser and wallet builder to TEXITcoin.
            </p>
            <p>
              The full file-by-file technical specification remains in the repository at
              <code className="ml-1 text-brass">docs/send-to-many-backport.md</code>. This page is
              the working guide: design, patch, build, proof, and rollout in one place.
            </p>
          </div>
        </section>

        <Step n="00" title="Prep the box — node-omni.texitcoin.org">
          <p>
            The test node lives at <code>node-omni.texitcoin.org</code> (52.55.22.141,
            t3.medium, Ubuntu 24.04). Only port 22 is open — that is correct; the node
            reaches the network outbound and RPC stays local.
          </p>
          <p className="mt-2">
            Connect with <strong>EC2 Instance Connect</strong> — no SSH keys needed:
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              Open the AWS Console → EC2 → Instances, select this instance (the one
              behind node-omni.texitcoin.org).
            </li>
            <li>
              Click <strong>Connect</strong> → "EC2 Instance Connect" tab →{" "}
              <strong>Connect</strong> (keep the default username shown).
            </li>
            <li>
              A browser terminal opens, already signed in as <code>ubuntu</code>.
              Everything below is pasted there.
            </li>
          </ol>
          <p className="mt-2">
            First, confirm you are on the right box — this should print the box's public
            IP (52.55.22.141) and hostname:
          </p>
          <Code>{`curl -s ifconfig.me && echo "" && hostname`}</Code>
          <p className="mt-2">
            t3.medium has 4 GB RAM and the build can spike past it. Add swap first, then
            the build dependencies. Paste this whole block in one go:
          </p>
          <Code>{`sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile && \\
  sudo mkswap /swapfile && sudo swapon /swapfile && \\
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

sudo apt-get update && sudo apt-get install -y \\
  build-essential libtool autotools-dev automake pkg-config bsdmainutils \\
  python3 libssl-dev libevent-dev libboost-all-dev libsqlite3-dev \\
  libminiupnpc-dev libzmq3-dev git curl`}</Code>
          <p>
            Everything below runs on that box. When you refer to it anywhere, use the
            hostname — the IP can change if the instance is stopped and restarted.
          </p>
        </Step>

        <Step n="01" title="Apply it">
          <p>
            Send To Many is already in the repository since v0.26.1 (commit{" "}
            <code>909a9ad</code>). The old full backport patch is retired. Apply only the
            v0.26.2 security fix, which closes the Nov 4 2026 amount-overflow theft:
          </p>
          <Code>{`cd ~
wget https://core.honest.money/patches/stm-amount-fix-v0.26.2.patch
sha256sum stm-amount-fix-v0.26.2.patch   # must start 147a4780c337fc96
git clone https://github.com/blockchainmint1/texitcoin
cd texitcoin
git checkout -b fix/stm-amount-v0.26.2 909a9ad
git apply --check ../stm-amount-fix-v0.26.2.patch   # dry run, should print nothing
git apply ../stm-amount-fix-v0.26.2.patch
git commit -am "omni: v0.26.2 Send To Many amount validation (retroactive)"`}</Code>
        </Step>

        <Step n="02" title="What it changes">
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <tbody>
                {FILES.map(([f, what]) => (
                  <tr key={f} className="border-b border-border/60">
                    <td className="py-2 pr-4 font-mono text-foreground">{f}</td>
                    <td className="py-2 text-muted-foreground">{what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Step>

        <Step n="03" title="Build a fresh node">
          <p>
            Standard TXC build (see{" "}
            <a
              href="https://texitcoin.org/build"
              target="_blank"
              rel="noreferrer"
              className="text-brass hover:text-foreground"
            >
              texitcoin.org/build
            </a>
            ). Build with the wallet enabled — the new RPCs are wallet-scoped. Build the
            bundled dependencies first; they include the Berkeley DB version the wallet
            requires, which Ubuntu 24.04 no longer ships.
          </p>
          <Code>{`cd ~/texitcoin/depends && make -j2
cd ~/texitcoin`}</Code>
          <p>
            Then configure <em>against those</em> dependencies. The{" "}
            <code>CONFIG_SITE</code> line is mandatory — without it configure searches the
            system instead and fails with{" "}
            <code>libdb_cxx headers missing</code> even though depends built it:
          </p>
          <Code>{`./autogen.sh
CONFIG_SITE=$PWD/depends/x86_64-pc-linux-gnu/share/config.site ./configure --enable-wallet
make -j2`}</Code>
          <p>
            Use <code>-j2</code> on a 2 vCPU box; <code>-j$(nproc)</code> with less than
            2 GB RAM per core invites the out-of-memory killer mid-compile.
          </p>
          <p>
            Reminder from the node probe: your running binary exposes 43 Omni RPCs while
            master has 85. A clean build from master should restore the whole{" "}
            <code>omni_send*</code> family before this patch even comes into play.
          </p>
        </Step>

        <Step n="04" title="Prove it on regtest first">
          <p>
            Do not point this at mainnet until regtest is green. Regtest is the same
            binary running a private pretend chain — minutes, free, and it runs on the
            same box next to the mainnet node without touching it. Regtest has{" "}
            <code>MSC_SEND_TO_MANY_BLOCK = 0</code>, so type 7 is live from genesis
            there. On mainnet, v0.26.1 switches it on at <strong>block 364,100</strong>{" "}
            (about 6 October 2026, 16:30 UTC).
          </p>
          <p>Start the private chain and its wallet (paste in one go):</p>
          <Code>{`cd ~/texitcoin
rm -rf ~/txc-regtest
mkdir -p ~/txc-regtest
cat > ~/txc-regtest/texitcoin.conf <<'EOF'
regtest=1
txindex=1
server=1
rpcallowip=127.0.0.1
fallbackfee=0.0001

[regtest]
rpcport=15749
rpcuser=txcregtest
rpcpassword=regtest-only-not-secret
EOF
./src/texitcoind -regtest -datadir=$HOME/txc-regtest -daemon
sleep 5
CLI="./src/texitcoin-cli -regtest -datadir=$HOME/txc-regtest"
$CLI createwallet regtest`}</Code>
          <p>Mine 101 blocks to a legacy address — Omni requires this address format for sender coin selection:</p>
          <Code>{`cd ~/texitcoin
CLI="./src/texitcoin-cli -regtest -datadir=$HOME/txc-regtest"
FROM=$($CLI getnewaddress "omni-funder" "legacy")
echo "$FROM" > ~/regtest-from.txt
$CLI generatetoaddress 101 "$FROM"
$CLI getbalance`}</Code>
          <p>
            <code>getbalance</code> should print 50. Now create a test token — a fixed
            issuance of 1,000,000 indivisible units:
          </p>
          <Code>{`cd ~/texitcoin
CLI="./src/texitcoin-cli -regtest -datadir=$HOME/txc-regtest"
FROM=$(cat ~/regtest-from.txt)
TX=$($CLI omni_sendissuancefixed "$FROM" 2 1 0 "STM" "" "TestTokens" "" "" "1000000")
$CLI generatetoaddress 1 "$FROM"
PROP=$($CLI omni_gettransaction "$TX" | grep -o '"propertyid"[ :]*[0-9]*' | grep -o '[0-9]*')
echo "PROPERTY ID: $PROP"
echo "$PROP" > ~/regtest-prop.txt`}</Code>
          <p>Then the real test — one transaction paying three addresses:</p>
          <Code>{`cd ~/texitcoin
CLI="./src/texitcoin-cli -regtest -datadir=$HOME/txc-regtest"
FROM=$(cat ~/regtest-from.txt)
PROP=$(cat ~/regtest-prop.txt)
A=$($CLI getnewaddress "receiver-a" "legacy")
B=$($CLI getnewaddress "receiver-b" "legacy")
C=$($CLI getnewaddress "receiver-c" "legacy")
$CLI omni_sendtomany "$FROM" "$PROP" \\
  '[{"address":"'$A'","amount":"100"},{"address":"'$B'","amount":"50"},{"address":"'$C'","amount":"25"}]'
$CLI generatetoaddress 1 "$FROM"
$CLI omni_getbalance "$A" "$PROP"
$CLI omni_getbalance "$B" "$PROP"
$CLI omni_getbalance "$C" "$PROP"`}</Code>
          <p>
            The three balances should read exactly <strong>100 / 50 / 25</strong> — that
            is Send To Many proven end to end, tokens actually landing on multiple
            addresses from one transaction. When finished,{" "}
            <code>$CLI stop</code> (with the same CLI prefix) shuts down only the
            regtest node; the mainnet node keeps running.
          </p>
          <p>
            Mainnet rejects type 7 with <code>-86022</code> until you deliberately
            broadcast{" "}
            <code>omni_sendactivation &lt;addr&gt; 19 &lt;block&gt; &lt;minclientver&gt;</code>.
          </p>
          <p>
            <strong className="text-foreground">Verified 2026-10-03</strong> on node-omni
            with the combined Send To Many + LWMA build: receivers 100 / 50 / 25, sender
            999,825 of 1,000,000. One caveat found in testing: receivers must be{" "}
            <strong>legacy</strong> addresses — the bulk-send encoder cannot yet read the
            newer default address type, so the wallet call above passes{" "}
            <code>"legacy"</code> explicitly. Decide before mainnet whether type 7 needs
            to support the newer address type too.
          </p>
        </Step>

        <Step n="05" title="Two things to watch">
          <p>
            <strong className="text-foreground">Output ordering is consensus.</strong> The
            payload references receivers by vout index. The new multi-receiver{" "}
            <code>WalletTxBuilder</code> appends dust outputs in list order right after the
            payload outputs, and refuses to build if the wallet inserts change ahead of
            them. If you ever see funds land on the wrong address in a tx that validates,
            that guard is the first place to look.
          </p>
          <p>
            <strong className="text-foreground">
              Pre-activation consensus must be identical.
            </strong>{" "}
            Run an old binary and the patched one over the same regtest chain before
            activating, and compare <code>omni_getcurrentconsensushash</code>. Matching
            hashes prove the patch is inert until feature 19 goes live.
          </p>
        </Step>

        <Step n="06" title="Monitor it — the node canary">
          <p>
            Once the node is up, stop eyeballing log files. One paste gives you a single
            verdict covering the build, the daemon, consensus with the network, the Omni
            parser, the new RPCs, the encoder vector, the activation gate and host health:
          </p>
          <Code>{`curl -fsSL "https://core.honest.money/install/node-canary.sh?v=$(date +%s)" | bash`}</Code>
          <p>
            Read-only — it never sends coins or changes node state.{" "}
            <Link to="/canary" className="text-brass hover:text-foreground">
              Full canary documentation
            </Link>
            , including baseline mode and how to read a FAIL.
          </p>
        </Step>

        <Step n="07" title="Find the Omni nodes — who actually needs this build">
          <p>
            The base coin is safe no matter what. The token layer is where everyone must
            upgrade: every node that parses Omni recomputes token balances itself, and an
            old one will silently skip Send To Many messages. Before anyone picks an
            activation block, we need to know how many of those nodes are live. The
            survey asks your node for every address it knows, connects to each one
            briefly, reads its version banner, and counts how many carry Omni:
          </p>
          <Code>{`curl -fsSL "https://core.honest.money/install/peer-survey.sh?v=$(date +%s)" | sudo bash -s 200`}</Code>
          <p>
            Read-only — it only connects, reads the banner, and disconnects. The number
            is how many addresses to try (100 takes a few minutes; <code>bash -s 250</code>{" "}
            goes wider). Two honest limits: it only sees addresses your node has been
            told about, and only nodes that accept inbound connections answer — so treat
            the Omni count as a floor, not the full population. The summary is also
            saved to <code>~/peer-survey-&lt;date&gt;.txt</code>.
          </p>
        </Step>

        <Step n="08" title="The built-in node list — adding new seed nodes">
          <p>
            A fresh node with an empty address book finds the network from a short list
            baked into the code. In <code>src/chainparams.cpp</code> that list is today
            just two entries:
          </p>
          <Code>{`vSeeds.emplace_back("node1.texitcoin.org");
vSeeds.emplace_back("node2.texitcoin.org");`}</Code>
          <p>
            To add more (node3 and the honest.money node), edit that block so it reads:
          </p>
          <Code>{`vSeeds.emplace_back("node1.texitcoin.org");
vSeeds.emplace_back("node2.texitcoin.org");
vSeeds.emplace_back("node3.texitcoin.org");
vSeeds.emplace_back("node-txc.honest.money");`}</Code>
          <p>
            Seed hosts must accept inbound connections on port <code>15740</code>;
            anything firewalled is useless as a seed. The change only affects nodes that
            start with no known peers — existing nodes keep using their saved address
            book. To point a node at extra peers <em>right now</em>, without rebuilding,
            add <code>addnode=</code> lines to its <code>texitcoin.conf</code> and
            restart.
          </p>
          <p>
            <strong className="text-foreground">Why so many probes go unanswered.</strong>{" "}
            Most addresses your node gossips about are ordinary wallets behind home
            routers — outbound only, no open port. They are on the network, they just
            cannot be called back. The survey therefore counts the reachable public
            nodes, which is exactly the set that matters for activation coordination.
          </p>
        </Step>

        <Step n="09" title="Also in v0.26.0 — smoother difficulty">
          <p>
            The next update also fixes the 2-hour difficulty seesaw: difficulty will adjust every
            block instead of every 40.{" "}
            <Link to="/chains/txc/difficulty" className="text-brass hover:text-foreground">
              Simulation, patch and test steps
            </Link>
            .
          </p>
        </Step>
      </div>
    </div>
  );
}
