import { createFileRoute, Link, Outlet } from "@tanstack/react-router";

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
    <div>
      <div className="border-b border-border">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 py-3">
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

      <main className="mx-auto max-w-6xl px-6 pb-16 pt-10">
        {/* Required: nested monitor routes render here. */}
        <Outlet />
      </main>
    </div>
  );
}
