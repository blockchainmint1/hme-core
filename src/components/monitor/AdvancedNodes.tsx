import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { fmtAgo, fmtInt } from "@/lib/monitor-types";
import {
  KNOWN_NODES,
  latestPerNode,
  matchesKnownNode,
  nodeReportsQuery,
  reportState,
} from "@/lib/node-reports";

function dot(color: string) {
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}

export function AdvancedNodes({ heading = "Advanced Nodes" }: { heading?: string }) {
  const { data: reports = [] } = useQuery(nodeReportsQuery);
  const rows = latestPerNode(reports);

  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl">{heading}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The four machines baked into the software, plus the Send To Many test box. Click any node for
        its full health page.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {Object.values(KNOWN_NODES).map((k) => {
          const rep = rows.find(
            (r) =>
              (k.ip && r.public_ip === k.ip) ||
              (r.node_name ?? r.hostname ?? r.node_key).toLowerCase() === k.label.toLowerCase(),
          );
          return (
            <div key={k.label} className="panel p-4">
              <div className="flex items-center gap-2">
                {dot(
                  !rep
                    ? "bg-muted"
                    : reportState(rep) === "up"
                      ? "bg-up"
                      : reportState(rep) === "warn"
                        ? "bg-warn"
                        : "bg-down",
                )}
                {rep ? (
                  <Link
                    to="/monitor/node/$key"
                    params={{ key: rep.node_key }}
                    className="underline decoration-dotted underline-offset-4"
                  >
                    {k.label}
                  </Link>
                ) : (
                  <span>{k.label}</span>
                )}
              </div>
              <div className="label-xs mt-1">{k.role}</div>
              <div className="num mt-2 text-xs text-muted-foreground">
                {rep
                  ? `${rep.subversion ?? "?"} · block ${fmtInt(rep.blocks)} · ${fmtInt(rep.connections)} peers · reported ${fmtAgo(rep.reported_at)}`
                  : "not reporting yet — install the reporting agent on this box"}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
