import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";
import { UpgradeBoard } from "@/components/UpgradeBoard";
import { NotesPanel } from "@/components/NotesPanel";
import { NodeProbe } from "@/components/NodeProbe";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TXC Core — TEXITcoin Network Updates, Code Changes & Nodes" },
      {
        name: "description",
        content:
          "The public home of TEXITcoin core development. Follow network updates, code changes, and node work — starting with the Omni layer Send To Many upgrade for bulk token transfers.",
      },
      {
        property: "og:title",
        content: "TXC Core — TEXITcoin Network Updates, Code Changes & Nodes",
      },
      {
        property: "og:description",
        content:
          "Where TEXITcoin core development happens in the open: protocol upgrades, code changes, and how to build and run nodes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-sm tracking-tight">
            TXC <span className="text-primary">Core</span>
          </Link>
          <nav className="flex items-center gap-5">
            <Link
              to="/backport"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Spec
            </Link>
            <Link
              to="/patch"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Patch &amp; build
            </Link>
            <Link
              to="/monitor"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Monitor
            </Link>


            <a

              href="https://texitcoin.org/build"
              target="_blank"
              rel="noreferrer"
              className="hidden text-mono-label text-muted-foreground hover:text-foreground sm:block"
            >
              Build docs
            </a>
            <a
              href="https://github.com/blockchainmint1/texitcoin"
              target="_blank"
              rel="noreferrer"
              className="hidden text-mono-label text-muted-foreground hover:text-foreground sm:block"
            >
              Repo
            </a>
            {loading ? null : user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await supabase.auth.signOut();
                  navigate({ to: "/auth" });
                }}
              >
                Sign out
              </Button>
            ) : (
              <Button size="sm" onClick={() => navigate({ to: "/auth" })}>
                Sign in
              </Button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pt-16">
        <section>
          <div className="h-px w-24 ember-rule" />
          <p className="mt-6 text-mono-label text-primary">TEXITcoin · core + omni layer 2</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.08] sm:text-6xl">
            TEXITcoin core development,
            <span className="text-brass"> in the open</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground">
            This is the public home for TXC network updates, code changes, and node
            operations. Every protocol upgrade is documented here — what is changing, why,
            the exact code, and how to build and test it yourself. Nothing about how the
            network evolves should be a mystery to the people running it.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/patch">Read the current upgrade</Link>
            </Button>
            <Button variant="outline" asChild>
              <a href="https://texitcoin.org/build" target="_blank" rel="noreferrer">
                Build a node
              </a>
            </Button>
          </div>

          <dl className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              {
                k: "Network updates",
                v: "What changes, and when",
                d: "Protocol upgrades, feature activations, and rollout plans — announced and explained here before they reach the network.",
              },
              {
                k: "Code changes",
                v: "Specs and patches",
                d: "Every change to the core software is published as a written spec and an applyable patch against the public repository.",
              },
              {
                k: "Nodes",
                v: "Build and run your own",
                d: "Step-by-step build and test instructions so any operator can reproduce the binaries and verify the work independently.",
              },
            ].map((item) => (
              <div key={item.k} className="panel p-5">
                <dt className="text-mono-label text-muted-foreground">{item.k}</dt>
                <dd className="mt-2 font-display text-lg text-foreground">{item.v}</dd>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="panel mt-16 p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-mono-label text-primary">In flight now</p>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">
                Send To Many — bulk Omni token transfers
              </h2>
            </div>
            <span className="rounded-full border border-border px-3 py-1 text-mono-label text-muted-foreground">
              status: patch ready · testing next
            </span>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
            The Omni layer running on TXC today predates the Send To Many transaction
            type, so every token payout is one transaction per recipient. We backported
            Omni transaction type 7 into the TEXITcoin Core 0.25.2 tree — one patch, 16
            files, gated behind a consensus activation so the network only switches when
            operators are ready. The spec, the patch, and the full build-and-test guide
            are public.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/backport">The spec</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/patch">The patch &amp; build guide</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/canary">The node canary</Link>
            </Button>
            <Button asChild variant="outline">
              <a
                href="https://github.com/blockchainmint1/texitcoin"
                target="_blank"
                rel="noreferrer"
              >
                The repository
              </a>
            </Button>
          </div>
        </section>

        {loading ? null : user ? (
          <>
            <NodeProbe />
            <UpgradeBoard />
            <NotesPanel />
          </>
        ) : (
          <section className="mt-16 border-t border-border pt-10">
            <h2 className="text-xl font-semibold">Contributor workspace</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              The live task board, build notes, and node probe are for the contributors
              doing the work. Everything that matters — specs, patches, and results — is
              published publicly on this site.
            </p>
            <Button className="mt-6" variant="outline" onClick={() => navigate({ to: "/auth" })}>
              Sign in
            </Button>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
