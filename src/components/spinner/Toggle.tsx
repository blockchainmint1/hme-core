interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ label, hint, checked, onChange, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`w-full flex items-center justify-between p-3 bg-background/50 rounded-lg border border-border/50 hover:border-border transition-colors text-left ${
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <div className="flex flex-col">
        <span className="text-sm text-foreground">{label}</span>
        {hint && <span className="text-[11px] text-muted-foreground mt-0.5">{hint}</span>}
      </div>
      <span
        className={`w-10 h-5 rounded-full relative transition-colors shrink-0 ml-3 ${
          checked ? "bg-primary" : "bg-secondary"
        }`}
      >
        <span
          className={`absolute top-1 size-3 rounded-full bg-white transition-all ${
            checked ? "right-1" : "left-1"
          }`}
        />
      </span>
    </button>
  );
}