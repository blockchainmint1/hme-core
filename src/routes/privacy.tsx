import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | TXC Core Workspace" },
      {
        name: "description",
        content:
          "How the TXC Core Workspace handles the small amount of data it stores for TEXITcoin core contributors.",
      },
      { property: "og:title", content: "Privacy Policy | TXC Core Workspace" },
      {
        property: "og:description",
        content: "What we store, why, and what we do not collect.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="Last updated: August 2026">
      <h2>The short version</h2>
      <p>
        We collect the minimum needed to run a contributor workspace: an account identifier
        and the work you choose to write down. No tracking pixels, no ad networks, no
        selling anything to anybody.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Account data</strong> — your email address (or the identifier from the
          sign-in provider you chose) and authentication timestamps.
        </li>
        <li>
          <strong>Workspace content</strong> — the upgrade tasks and build notes you create
          or edit, along with when they were changed.
        </li>
        <li>
          <strong>Operational logs</strong> — standard server logs used to keep the service
          running and secure.
        </li>
      </ul>

      <h2>What we do not collect</h2>
      <p>
        We do not collect wallet keys, seed phrases, node credentials, or on-chain identity.
        Never paste those into this workspace. We do not run third-party analytics or
        advertising trackers.
      </p>

      <h2>Who can see your content</h2>
      <p>
        Workspace content is visible to other signed-in contributors. It is not public.
        Signed-out visitors see nothing but the public pages.
      </p>

      <h2>Retention and deletion</h2>
      <p>
        Content persists until it is deleted from the workspace. Ask a maintainer to remove
        your account and we will delete it and its associated records.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy belong with the maintainers of the{" "}
        <a href="https://github.com/blockchainmint1/texitcoin" target="_blank" rel="noreferrer">
          TEXITcoin core repository
        </a>
        .
      </p>
    </LegalPage>
  );
}
