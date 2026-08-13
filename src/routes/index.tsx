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
      { title: "TXC Core Workspace — Omni Bulk Transfer Upgrade" },
      {
        name: "description",
        content:
          "Coordination workspace for TEXITcoin core: upgrading the Omni layer 2 to a version that supports bulk token transfers.",
      },
      { property: "og:title", content: "TXC Core Workspace — Omni Bulk Transfer Upgrade" },
      {
        property: "og:description",
        content:
          "Tracking the work to move TEXITcoin's Omni layer onto a build that supports Send To Many bulk token transfers.",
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
            TXC <span className="text-primary">Core</span> Workspace
          </Link>
          <nav className="flex items-center gap-5">
            <Link
              to="/backport"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Backport spec
            </Link>
            <Link
              to="/patch"
              className="text-mono-label text-brass hover:text-foreground"
            >
              Patch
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
            Get the Omni layer onto a build that can pay
            <span className="text-brass"> many people at once</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground">
            The Omni layer running on TXC today predates the Send To Many transaction type, so
            every token payout is one transaction per recipient. This workspace tracks the
            upgrade: pinning what we run, diffing our fork against upstream, rebasing chain
            params, testing bulk transfers, and planning the feature activation.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <Button asChild>
                <a href="#board">Open the board</a>
              </Button>
            ) : (
              <Button onClick={() => navigate({ to: "/auth" })}>Sign in to contribute</Button>
            )}
            <Button variant="outline" asChild>
              <a href="https://texitcoin.org/build" target="_blank" rel="noreferrer">
                Build instructions
              </a>
            </Button>
          </div>

          <dl className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              {
                k: "The blocker",
                v: "No omni_sendtomany",
                d: "Bulk transfers need the Send To Many transaction type, which our current Omni build does not implement.",
              },
              {
                k: "The lift",
                v: "Rebase the fork",
                d: "TXC-specific chain params and patches have to be re-applied on top of a newer Omni Core base.",
              },
              {
                k: "The gate",
                v: "Feature activation",
                d: "Even with new binaries, STM stays inert until the consensus feature is activated and operators upgrade.",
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

        {loading ? null : user ? (
          <>
            <NodeProbe />
            <UpgradeBoard />
            <NotesPanel />
          </>
        ) : (
          <section className="panel mt-16 p-8 text-center">
            <h2 className="text-xl font-semibold">The board is for contributors</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Sign in to see and edit the upgrade tasks, build notes and findings.
            </p>
            <Button className="mt-6" onClick={() => navigate({ to: "/auth" })}>
              Sign in
            </Button>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
