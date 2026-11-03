import { createFileRoute, Link, Outlet } from "@tanstack/react-router";

const LINKS = [
  ["/chains/txc", "Overview"],
  ["/chains/txc/send-to-many", "Send To Many"],
  ["/chains/txc/difficulty", "Difficulty"],
  ["/chains/txc/checkpoint-security", "Checkpoint security"],
  ["/chains/txc/privacy", "Privacy"],
  ["/chains/isk", "ISK"],
] as const;

export const Route = createFileRoute("/chains/txc")({
  component: CodeLayout,
});

function CodeLayout() {
  return (
    <div>
      <div className="border-b border-border">
        <nav aria-label="Code section" className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-6 py-3">
          {LINKS.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/chains/txc" }}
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
