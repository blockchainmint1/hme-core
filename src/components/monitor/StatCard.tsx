import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: "primary" | "up" | "down" | "warn";
}) {
  const valueColor =
    accent === "up"
      ? "text-up"
      : accent === "down"
        ? "text-down"
        : accent === "warn"
          ? "text-warn"
          : accent === "primary"
            ? "text-primary"
            : "text-foreground";
  return (
    <div className="panel p-4">
      <div className="label-xs">{label}</div>
      <div className={`num mt-2 text-2xl leading-none ${valueColor}`}>{value}</div>
      {sub ? <div className="num mt-2 text-xs text-muted-foreground">{sub}</div> : null}
    </div>
  );
}