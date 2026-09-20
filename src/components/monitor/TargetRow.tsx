import { Sparkbars } from "./Sparkbars";
import { StatusDot } from "./StatusDot";
import type { TargetStatus } from "@/lib/monitor-queries";
import { fmtAgo } from "@/lib/monitor-types";

function metricChips(metrics: Record<string, unknown>) {
  const interesting: Array<[string, string]> = [];
  const push = (key: string, label: string) => {
    const v = metrics[key];
    if (v !== undefined && v !== null && typeof v !== "object") {
      interesting.push([label, String(v)]);
    }
  };
  push("blocks", "height");
  push("size", "mempool tx");
  push("connections", "peers");
  push("chain", "chain");
  push("subversion", "version");
  push("workers", "workers");
  return interesting.slice(0, 4);
}

/** Targets stored as `env:NAME` point at a private endpoint — never show the address. */
function displayUrl(url: string) {
  return url.startsWith("env:") ? "private endpoint (credentialed)" : url;
}

export function TargetRow({ status }: { status: TargetStatus }) {
  const { target, latest, history, uptimePct, avgLatency } = status;
  const chips = metricChips((latest?.metrics ?? {}) as Record<string, unknown>);

  return (
    <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <StatusDot ok={latest ? latest.ok : null} live />
          <span className="truncate font-display text-lg leading-none">{target.name}</span>
          {target.auto_discovered ? (
            <span className="label-xs rounded border border-border px-1.5 py-0.5">discovered</span>
          ) : null}
          {!target.enabled ? (
            <span className="label-xs rounded border border-border px-1.5 py-0.5">paused</span>
          ) : null}
        </div>
        <div className="num mt-1.5 truncate text-xs text-muted-foreground">
          {displayUrl(target.url)}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {chips.map(([label, value]) => (
            <span key={label} className="num text-xs text-muted-foreground">
              <span className="label-xs">{label}</span> {value}
            </span>
          ))}
          {latest?.error ? (
            <span className="num truncate text-xs text-down">{latest.error}</span>
          ) : null}
        </div>
      </div>

      <div className="flex items-end gap-6">
        <div className="text-right">
          <div className="label-xs">latency</div>
          <div className="num text-sm">
            {latest?.latency_ms !== null && latest?.latency_ms !== undefined
              ? `${latest.latency_ms} ms`
              : "--"}
          </div>
          <div className="num text-[11px] text-muted-foreground">
            avg {avgLatency ? `${Math.round(avgLatency)} ms` : "--"}
          </div>
        </div>
        <div className="text-right">
          <div className="label-xs">uptime</div>
          <div className="num text-sm">{uptimePct === null ? "--" : `${uptimePct.toFixed(1)}%`}</div>
          <div className="num text-[11px] text-muted-foreground">{fmtAgo(latest?.checked_at)}</div>
        </div>
        <Sparkbars history={history} />
      </div>
    </div>
  );
}