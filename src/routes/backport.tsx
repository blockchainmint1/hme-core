import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/backport")({
  head: () => ({
    meta: [
      { title: "Send To Many Backport Spec | TXC Core" },
      {
        name: "description",
        content:
          "File-by-file spec for backporting Omni transaction type 7 (Send To Many) into the TEXITcoin Core 0.25.2 / Omni 0.9.1 tree.",
      },
      { property: "og:title", content: "Send To Many Backport Spec | TXC Core" },
      {
        property: "og:description",
        content:
          "Wire format, parser, consensus rules, activation gate and RPCs for bulk TXC token transfers.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BackportPage,
});

function Code({ children }: { children: ReactNode }) {
  return (
    <pre className="mt-4 overflow-x-auto rounded-md border border-border bg-card/60 p-4 text-xs leading-6 text-foreground">
      <code>{children}</code>
    </pre>
  );
}

function Section({
  n,
  title,
  file,
  children,
}: {
  n: string;
  title: string;
  file?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-border py-10">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-mono-label text-primary">{n}</span>
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      </div>
      {file ? (
        <p className="mt-1 text-mono-label text-muted-foreground">{file}</p>
      ) : null}
      <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function BackportPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-display text-sm tracking-tight text-foreground">
            TXC <span className="text-primary">Core</span> Workspace
          </Link>
          <Link to="/" className="text-mono-label text-muted-foreground hover:text-foreground">
            Back to board
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="h-px w-20 ember-rule" />
        <h1 className="mt-6 text-4xl font-semibold text-foreground">
          Send To Many backport spec
        </h1>
        <p className="mt-3 text-mono-label text-muted-foreground">
          Omni tx type 7 &middot; target: TexitCoinCore 0.25.2 / Omni 0.9.1 &middot; source:
          OmniLayer/omnicore v0.12.0.1
        </p>

        <p className="mt-8 text-base leading-7 text-foreground">
          We do not rebase onto upstream v0.12.0.1 &mdash; that release sits on Bitcoin Core
          0.20.1 and our tree is already on a 0.25.2 base, so a rebase would be a downgrade.
          We port type 7 into our tree instead. The surrounding machinery (payload encoders,
          the activation system, the wallet tx builder, the whole{" "}
          <code className="text-brass">omni_send*</code> family) already exists in our source,
          so this is additive.
        </p>

        <Section n="00" title="First: the running node is not master HEAD">
          <p>
            The live node reports <code className="text-brass">/TexitCoinCore:0.25.2(Omni:0.9.1)/</code>{" "}
            and exposes only <strong className="text-foreground">43</strong> Omni RPCs &mdash;
            payload builders, raw-tx helpers and getters. No{" "}
            <code>omni_send</code>, <code>omni_sendall</code>, <code>omni_sendrawtx</code>,{" "}
            <code>omni_gettransaction</code>.
          </p>
          <p>
            But <code className="text-brass">master</code> in the repo does contain all of them
            &mdash; 85 <code>omni_*</code> registrations across rpctx.cpp and rpc.cpp. And
            wallets are loaded on the node (<code>listwallets</code> returns{" "}
            <code>["watch","hot2","hot"]</code>), so this is not a runtime{" "}
            <code>--disable-wallet</code>.
          </p>
          <p className="text-foreground">
            The deployed binary was built from an older commit or a different branch than
            master. Step one is to rebuild master and re-probe &mdash; a chunk of the "missing"
            surface likely comes back for free, which shrinks the RPC work below.
          </p>
        </Section>

        <Section n="01" title="Wire format (type 7, version 0)">
          <Code>{`offset  size  field
0       2     transaction version   uint16 BE  = 0
2       2     transaction type      uint16 BE  = 7
4       4     property id           uint32 BE
8       1     number of receivers   uint8
9       9*n   per receiver: output index (uint8) + amount (uint64 BE)`}</Code>
          <p>
            Minimum valid packet is 9 bytes. Receivers are referenced by{" "}
            <strong className="text-foreground">output index in the funding transaction</strong>,
            not by address &mdash; the parser resolves index to address from the transaction's
            own outputs. 255 receivers is the encoding ceiling; OP_RETURN size and Class C
            packet chaining bite first.
          </p>
        </Section>

        <Section n="02" title="Payload encoder" file="src/omnicore/createpayload.{h,cpp}">
          <p>
            Ports verbatim &mdash; <code>PUSH_BACK_BYTES</code> and the{" "}
            <code>SwapByteOrder*</code> helpers already exist in our tree.
          </p>
          <Code>{`std::vector<unsigned char> CreatePayload_SendToMany(
    uint32_t propertyId,
    std::vector<std::tuple<uint8_t, uint64_t>> outputValues);`}</Code>
        </Section>

        <Section n="03" title="Parser and consensus" file="src/omnicore/tx.{h,cpp}">
          <p>New state on CMPTransaction, reset in Init():</p>
          <Code>{`uint8_t numberOfSTMReceivers;
std::vector<std::tuple<uint8_t, uint64_t>> outputValuesForSTM;
std::map<uint8_t, std::string> validOutputAddressesForSTM;`}</Code>
          <p>
            Three dispatch sites take a <code>case MSC_TYPE_SEND_TO_MANY</code>:{" "}
            <code>strTransactionType()</code>, <code>interpret_Transaction()</code>,{" "}
            <code>interpretPacket()</code>.
          </p>
          <p className="text-foreground">
            <code>logicMath_SendToMany()</code> validates every output first, then mutates
            balances in a second loop. A partial apply here is a consensus split.
          </p>
          <Code>{`-22  type/version not permitted at this block  (the activation gate)
-23  value zero or out of range
-24  property does not exist
-25  sender balance below total
-26  output index does not resolve to a destination
-27  non-fungible property, or empty receiver
-28  sum of per-output amounts != declared total
-29  valid receiver count != declared receiver count`}</Code>
          <p>
            <strong className="text-foreground">The one piece that is not copy-paste:</strong>{" "}
            populating <code>validOutputAddressesForSTM</code>. Upstream fills it while walking
            vouts during transaction parsing; our 0.25.2 base has a different output-scanning
            loop (Litecoin address types, taproot-era <code>ExtractDestination</code>), so this
            hook has to be written against our parser. Keep the rules: key by vout index, skip
            the OP_RETURN payload outputs, skip anything that does not decode to a single valid
            destination, and never deduplicate &mdash; two outputs to the same address are two
            receivers.
          </p>
        </Section>

        <Section n="04" title="Activation gate" file="src/omnicore/rules.{h,cpp}">
          <Code>{`const uint16_t FEATURE_SEND_TO_MANY = 19;
int MSC_SEND_TO_MANY_BLOCK;   // CConsensusParams

// restriction table
{ MSC_TYPE_SEND_TO_MANY, MP_TX_PKT_V0, false, MSC_SEND_TO_MANY_BLOCK },

// mainnet: 999999 (off until activated)   testnet/regtest: 0`}</Code>
          <p>
            Five sites in rules.cpp: the restriction table, the three network param blocks, and
            the <code>ActivateFeature</code> / <code>DeactivateFeature</code> /{" "}
            <code>GetFeatureName</code> / <code>IsFeatureActivated</code> switches.
          </p>
          <p className="text-foreground">
            This chain has never activated a feature &mdash;{" "}
            <code>omni_getactivations</code> returns empty. The activation mechanism itself is
            untested here, so it gets its own regtest pass.
          </p>
        </Section>

        <Section n="05" title="RPC layer" file="src/omnicore/rpcpayload.cpp, rpctx.cpp">
          <Code>{`omni_createpayload_sendtomany propertyid [{"output": n, "amount": "x"}, ...]
omni_sendtomany "fromaddress" propertyid [{"address": "...", "amount": "..."}, ...]`}</Code>
          <p>
            The non-obvious part is the two-pass dry run: payload size determines how many
            OP_RETURN outputs exist, which determines the starting vout index for receivers.
            Build a throwaway payload, call <code>GetDryPayloadOutputCount</code>, then rebuild
            with real indices starting at that count.
          </p>
          <p className="text-foreground">
            The real wallet-side dependency is a <code>WalletTxBuilder</code> overload taking
            an ordered <code>std::vector&lt;std::string&gt;</code> of receiver addresses, one
            dust output each. Every existing <code>omni_send*</code> takes a single{" "}
            <code>toAddress</code>; nothing in our tree emits ordered receiver outputs yet, and
            that ordering is exactly what the payload's output indices point at. Get it wrong
            and funds land on the wrong addresses in a perfectly valid-looking transaction.
          </p>
          <p>
            Also needed: <code>ParseStmOutputIndex</code> (rpcvalues) and{" "}
            <code>RequireBoundedStmReceiverNumber</code> (rpcrequirements).
          </p>
          <p>First unit-test vector for the encoder, from upstream docs:</p>
          <Code>{`propertyid 31, [{2, "10.5"}, {3, "0.5"}, {5, "15.0"}]
-> 000000070000001f0302000000003e95ba80030000000002faf080050000000059682f00

   0000      version 0
   0007      type 7
   0000001f  property 31
   03        3 receivers
   02 000000003e95ba80   vout 2, 10.5
   03 0000000002faf080   vout 3, 0.5
   05 0000000059682f00   vout 5, 15.0`}</Code>

        </Section>

        <Section n="06" title="Regtest validation">
          <ul className="ml-5 list-disc space-y-2">
            <li>Issue a managed property, grant supply, send to 2 receivers, verify balances.</li>
            <li>
              Round-trip: <code>omni_getpayload</code> against{" "}
              <code>omni_createpayload_sendtomany</code>.
            </li>
            <li>Scale to 50 and 255 receivers; record where chaining actually breaks.</li>
            <li>One negative test per error code above, especially -28 and -26.</li>
            <li>
              Activation dry run with mainnet-like params: reject with -22, broadcast activation
              for feature 19, mine past the height, confirm it succeeds.
            </li>
            <li className="text-foreground">
              Run old and new binaries side by side over the same chain pre-activation &mdash;{" "}
              <code>omni_getcurrentconsensushash</code> must match. That proves the patch is
              inert until we say go.
            </li>
          </ul>
        </Section>

        <Section n="07" title="Mainnet rollout">
          <p>
            Activation is a consensus change. Any node, explorer or exchange integration left on
            the old binary past the activation height will compute wrong balances for any
            address that receives a type-7 send. Before a height gets picked we need an
            inventory of every node and service on the network, and{" "}
            <code>min_client_version</code> set on the activation transaction so old clients
            refuse to follow rather than silently diverging. Two weeks of blocks minimum between
            announcement and activation.
          </p>
        </Section>

        <p className="border-t border-border pt-8 text-sm text-muted-foreground">
          Full spec with the complete code blocks lives in the repo at{" "}
          <code className="text-brass">docs/send-to-many-backport.md</code>. Build instructions:{" "}
          <a
            href="https://texitcoin.org/build"
            className="text-brass underline underline-offset-4"
            target="_blank"
            rel="noreferrer"
          >
            texitcoin.org/build
          </a>
          .
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
