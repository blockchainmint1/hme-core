import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/patch")({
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
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link to="/" className="text-mono-label text-brass hover:text-foreground">
          ← TXC Core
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
            href="/patches/send-to-many.patch"
            download
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Download send-to-many.patch
          </a>
          <Link
            to="/backport"
            className="rounded-md border border-border px-4 py-2 text-sm text-foreground hover:bg-card"
          >
            Read the spec
          </Link>
        </div>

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
            Work on a branch. The patch applies with standard paths (<code>-p1</code>).
            On the box, start in your home directory:
          </p>
          <Code>{`cd ~
wget https://core.honest.money/patches/send-to-many.patch
git clone https://github.com/blockchainmint1/texitcoin
cd texitcoin
git checkout -b feature/send-to-many
git apply --check ../send-to-many.patch   # dry run, should print nothing
git apply ../send-to-many.patch
git commit -am "omni: backport Send To Many (tx type 7)"`}</Code>
          <p>
            If <code>--check</code> complains, master has moved; send me the reject output
            and I will regenerate against the new HEAD.
          </p>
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
          <p>Do not point this at mainnet until regtest is green.</p>
          <Code>{`src/texitcoind -regtest -daemon -server
CLI="src/texitcoin-cli -regtest"

# 1. the RPCs exist (wallet-scoped)
$CLI help omni_sendtomany
$CLI help omni_createpayload_sendtomany

# 2. encoder matches the known-good upstream vector
$CLI omni_createpayload_sendtomany 31 \\
  '[{"output":2,"amount":"10.5"},{"output":3,"amount":"0.5"},{"output":5,"amount":"15.0"}]'
# -> 000000070000001f0302000000003e95ba80030000000002faf080050000000059682f00

# 3. real send: issue tokens, then pay two receivers in one tx
$CLI omni_sendissuancemanaged "$FROM" 2 1 0 "Test" "" "STM" "" ""
$CLI generatetoaddress 1 "$FROM"
$CLI omni_sendgrant "$FROM" "$FROM" $PROP "1000"
$CLI generatetoaddress 1 "$FROM"
$CLI omni_sendtomany "$FROM" $PROP \\
  '[{"address":"'$A'","amount":"10"},{"address":"'$B'","amount":"25"}]'
$CLI generatetoaddress 1 "$FROM"
$CLI omni_getbalance "$A" $PROP
$CLI omni_getbalance "$B" $PROP`}</Code>
          <p>
            Regtest has <code>MSC_SEND_TO_MANY_BLOCK = 0</code>, so type 7 is live from
            genesis there. Mainnet is set to <code>999999999</code> — it will reject type
            7 with <code>-86022</code> until you deliberately broadcast{" "}
            <code>omni_sendactivation &lt;addr&gt; 19 &lt;block&gt; &lt;minclientver&gt;</code>.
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
      </div>
      <SiteFooter />
    </div>
  );
}
