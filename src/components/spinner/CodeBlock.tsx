import { useState } from "react";
import { toast } from "sonner";
import { downloadText } from "@/lib/spinner/download";

interface Props {
  code: string;
  language?: string;
  downloadName?: string;
  downloadMime?: string;
  className?: string;
}

export function CodeBlock({ code, language, downloadName, downloadMime, className }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Clipboard unavailable");
    }
  };

  return (
    <div className={`group relative ${className ?? ""}`}>
      <div className="flex items-center justify-between px-4 py-2 border border-border border-b-0 rounded-t-lg bg-background/60">
        <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
          {language ?? "shell"}
        </span>
        <div className="flex gap-2">
          {downloadName && (
            <button
              type="button"
              onClick={() => downloadText(downloadName, code, downloadMime)}
              className="px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-muted-foreground border border-border rounded hover:text-foreground hover:border-primary transition-colors"
            >
              Download
            </button>
          )}
          <button
            type="button"
            onClick={copy}
            className="px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-muted-foreground border border-border rounded hover:text-foreground hover:border-primary transition-colors"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <pre className="bg-background border border-border rounded-b-lg p-4 font-mono text-xs leading-relaxed text-foreground/90 overflow-x-auto max-h-[60vh]">
        {code}
      </pre>
    </div>
  );
}