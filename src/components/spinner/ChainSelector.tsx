import { CHAIN_ORDER, CHAIN_SPECS, type ChainId } from "@/lib/spinner/chains";

interface Props {
  chain: ChainId;
  onChange: (chain: ChainId) => void;
}

export function ChainSelector({ chain, onChange }: Props) {
  const active = CHAIN_SPECS[chain];
  return (
    <div className="mt-6">
      <div className="inline-flex items-center bg-card/60 border border-border rounded-xl p-1 gap-1">
        {CHAIN_ORDER.map((id) => {
          const spec = CHAIN_SPECS[id];
          const isActive = id === chain;
          const disabled = !!spec.comingSoon;
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onChange(id)}
              className={`px-4 py-2 rounded-lg text-xs font-mono uppercase tracking-widest transition-colors ${
                isActive
                  ? "bg-primary text-background"
                  : disabled
                    ? "text-muted-foreground/40 cursor-not-allowed"
                    : "text-muted-foreground hover:text-foreground"
              }`}
              title={disabled ? "Coming soon" : spec.displayName}
            >
              <span className="font-bold">{spec.short}</span>
              <span className="ml-2 normal-case tracking-normal text-[10px] opacity-80">
                {spec.displayName}
              </span>
              {disabled && (
                <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded bg-foreground/10">
                  soon
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}