import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use | TXC Core Workspace" },
      {
        name: "description",
        content:
          "Terms of use for the TXC Core Workspace, the coordination space for TEXITcoin core and Omni layer 2 development.",
      },
      { property: "og:title", content: "Terms of Use | TXC Core Workspace" },
      {
        property: "og:description",
        content: "Terms of use for the TEXITcoin core development workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Terms of Use" updated="Last updated: August 2026">
      <h2>1. What this is</h2>
      <p>
        TXC Core Workspace is a working tool for people building and maintaining TEXITcoin
        core and its Omni layer 2. It is not a wallet, an exchange, a custodian, or a
        financial service. Nothing here is investment advice.
      </p>

      <h2>2. Access</h2>
      <p>
        Access requires an account. You are responsible for your credentials and for
        everything done under your account. We may suspend access that is abusive,
        unlawful, or that puts the project or its contributors at risk.
      </p>

      <h2>3. Contributions</h2>
      <p>
        Notes, tasks and technical content you add to this workspace are shared with other
        signed-in contributors. Do not post secrets, private keys, seed phrases, or anyone
        else&apos;s confidential information. Code contributions to TEXITcoin are governed by
        the license in the{" "}
        <a href="https://github.com/blockchainmint1/texitcoin" target="_blank" rel="noreferrer">
          core repository
        </a>
        , not by this document.
      </p>

      <h2>4. Software is provided as-is</h2>
      <p>
        TEXITcoin, the Omni layer, build instructions, and everything referenced here are
        provided without warranty of any kind. Running node software, upgrading consensus
        code, and broadcasting transactions carry real risk, including permanent loss of
        funds. You are responsible for your own backups, testing, and operational
        decisions.
      </p>

      <h2>5. No liability</h2>
      <p>
        To the maximum extent permitted by law, the maintainers and contributors are not
        liable for any loss arising from use of this workspace, the software it describes,
        or the network itself.
      </p>

      <h2>6. Changes</h2>
      <p>
        These terms may change as the project evolves. Continued use after a change means
        you accept the updated terms.
      </p>
    </LegalPage>
  );
}
