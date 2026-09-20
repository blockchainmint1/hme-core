import { createFileRoute, Link, Outlet } from "@tanstack/react-router";

import { SiteFooter } from "@/components/SiteFooter";

const LINKS: Array<[string, string]> = [
  ["/monitor", "Overview"],
  ["/monitor/nodes", "Nodes & RPC"],
  ["/monitor/reports", "Node Reports"],
  ["/monitor/mining", "Mining"],
  ["/monitor/chain", "Chain"],
  ["/monitor/payouts", "Payouts"],
  ["/monitor/ecosystem", "Ecosystem"],
];

export const Route = createFileRoute("/monitor")({
  component: MonitorLayout,
});

function MonitorLayout() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link to="/" className="font-display text-sm tracking-tight">
            TXC <span className="text-primary">Core</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4">
            {LINKS.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: to === "/monitor" }}
                activeProps={{ className: "text-mono-label text-primary" }}
                inactiveProps={{
                  className: "text-mono-label text-brass hover:text-foreground",
                }}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-16 pt-10">
        {/* Required: nested monitor routes render here. */}
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
}
