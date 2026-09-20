import type { MonitorCheck } from "@/lib/monitor-types";

export function Sparkbars({ history, bars = 32 }: { history: MonitorCheck[]; bars?: number }) {
  const slice = history.slice(0, bars).reverse();
  const max = Math.max(1, ...slice.map((c) => c.latency_ms ?? 0));
  return (
    <div className="flex h-8 items-end gap-[2px]" aria-hidden>
      {Array.from({ length: bars }).map((_, i) => {
        const check = slice[i - (bars - slice.length)];
        if (!check)
          return <span key={`gap-${i}`} className="w-[3px] rounded-sm bg-grid" style={{ height: 3 }} />;
        const h = Math.max(3, ((check.latency_ms ?? 0) / max) * 32);
        return (
          <span
            key={`c-${check.id}`}
            className={`w-[3px] rounded-sm ${check.ok ? "bg-up" : "bg-down"}`}
            style={{ height: h }}
            title={`${new Date(check.checked_at).toLocaleString()} — ${check.ok ? "up" : "down"} ${check.latency_ms ?? "?"}ms`}
          />
        );
      })}
    </div>
  );
}