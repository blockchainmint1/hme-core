import { createFileRoute, Link, Outlet } from "@tanstack/react-router";

const CHAINS = [
  ["/chains", "All chains"],
  ["/chains/txc", "TXC"],
  ["/chains/isk", "ISK"],
  ["/chains/zcu", "ZCU"],
] as const;

export const Route = createFileRoute("/chains")({
  component: ChainsLayout,
});

function ChainsLayout() {
  return (
    <div>
      <div className="border-b border-border bg-card/40">
        <nav aria-label="Chains" className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-6 py-3">
          {CHAINS.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/chains" }}
              activeProps={{ className: "text-mono-label whitespace-nowrap text-primary" }}
              inactiveProps={{ className: "text-mono-label whitespace-nowrap text-brass hover:text-foreground" }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
