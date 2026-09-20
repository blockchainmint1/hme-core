import { Link, useNavigate } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const NAV: Array<{ to: string; label: string }> = [
  { to: "/backport", label: "Spec" },
  { to: "/patch", label: "Patch & build" },
  { to: "/canary", label: "Canary" },
  { to: "/monitor", label: "Monitor" },
  { to: "/setup", label: "Node setup" },
  { to: "/versions", label: "Versions" },
];

export function SiteHeader() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
        <Link to="/" className="font-display text-sm tracking-tight">
          Honest <span className="text-primary">Money</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-5">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-mono-label text-brass hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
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
  );
}
