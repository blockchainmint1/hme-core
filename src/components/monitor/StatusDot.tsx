export function StatusDot({ ok, live = false }: { ok: boolean | null; live?: boolean }) {
  const color = ok === null ? "bg-muted-foreground" : ok ? "bg-up" : "bg-down";
  return (
    <span className="relative inline-flex h-2.5 w-2.5 shrink-0">
      <span className={`h-2.5 w-2.5 rounded-full ${color} ${live && ok ? "live-dot" : ""}`} />
    </span>
  );
}