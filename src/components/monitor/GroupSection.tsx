import { TargetRow } from "./TargetRow";
import type { TargetStatus } from "@/lib/monitor-queries";

export function GroupSection({
  title,
  description,
  statuses,
  emptyHint,
}: {
  title: string;
  description?: string;
  statuses: TargetStatus[];
  emptyHint?: string;
}) {
  const up = statuses.filter((s) => s.latest?.ok).length;
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
        <h2 className="font-display text-2xl leading-none">{title}</h2>
        <span className="num text-xs text-muted-foreground">
          {up}/{statuses.length} up
        </span>
      </div>
      {description ? <p className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-4 grid gap-3">
        {statuses.length === 0 ? (
          <div className="panel p-6 text-sm text-muted-foreground">
            {emptyHint ?? "Nothing tracked here yet."}
          </div>
        ) : (
          statuses.map((status) => <TargetRow key={status.target.id} status={status} />)
        )}
      </div>
    </section>
  );
}