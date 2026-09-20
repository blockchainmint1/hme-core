import type { Asset } from "@/lib/monitor-types";

export function AssetTabs({
  assets,
  value,
  onChange,
}: {
  assets: Asset[];
  value: string;
  onChange: (symbol: string) => void;
}) {
  if (assets.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {assets.map((asset) => {
        const active = asset.symbol === value;
        return (
          <button
            key={asset.symbol}
            type="button"
            onClick={() => onChange(asset.symbol)}
            aria-pressed={active}
            title={asset.name}
            className={`num rounded-sm border px-3 py-1.5 text-xs uppercase tracking-wider transition-colors ${
              active
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
            }`}
          >
            {asset.symbol}
          </button>
        );
      })}
    </div>
  );
}