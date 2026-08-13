import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/manifesto")({
  head: () => ({
    meta: [
      { title: "Manifesto | TXC Core Workspace" },
      {
        name: "description",
        content:
          "Why TEXITcoin core exists: honest money, verifiable code, and a token layer that can actually pay people.",
      },
      { property: "og:title", content: "Manifesto | TXC Core Workspace" },
      {
        property: "og:description",
        content:
          "Honest money, verifiable code, and a token layer that can actually pay people.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Manifesto,
});

function Manifesto() {
  return (
    <LegalPage title="Manifesto" updated="Part of the honest.money ecosystem">
      <p className="lead">
        Money is a record of work already done. When that record can be quietly rewritten,
        everything built on top of it is a rumour. TEXITcoin exists because the record
        should be verifiable by anyone, owned by no one, and boring enough to trust.
      </p>

      <h2>Code you can read</h2>
      <p>
        Every consensus rule lives in a public repository. If a rule cannot be read,
        compiled, and reproduced by an ordinary person with an ordinary machine, it is not a
        rule — it is a promise. We ship source, build instructions, and reproducible
        binaries, and we keep{" "}
        <a href="https://texitcoin.org/build" target="_blank" rel="noreferrer">
          texitcoin.org/build
        </a>{" "}
        honest about what it actually takes to run a node.
      </p>

      <h2>Tokens that can move</h2>
      <p>
        A token layer that cannot pay a hundred people in one transaction is a demo, not
        infrastructure. Bulk transfers are not a convenience feature; they are the
        difference between a chain that settles real payroll, dividends and rewards, and one
        that quietly forces everyone back onto a spreadsheet and a bank. Upgrading the Omni
        layer to support them is the current work, and it is the whole reason this workspace
        exists.
      </p>

      <h2>Upgrades in the open</h2>
      <p>
        Consensus changes get planned in public, tested on regtest and testnet, and
        activated on a schedule operators can see coming. No surprise forks. No silent
        binaries. If an upgrade cannot survive being explained, it should not ship.
      </p>

      <h2>Nobody&apos;s permission</h2>
      <p>
        The network does not ask who you are or where you live. It asks whether your
        transaction is valid. That is the only gate that scales, and the only one worth
        defending.
      </p>

      <h2>Do the unglamorous work</h2>
      <p>
        Rebasing forks, chasing build dependencies, diffing chain params, writing the doc
        nobody wanted to write. That is what keeps honest money honest. Everything else is
        marketing.
      </p>
    </LegalPage>
  );
}
