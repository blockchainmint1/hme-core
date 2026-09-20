import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MIN_CPU, MIN_RAM_GB } from "@/lib/spinner/types";
import { getChainSpec, type ChainId } from "@/lib/spinner/chains";
import { getLatestReleaseTag } from "@/lib/spinner/release.functions";

export function StatStrip({ chain }: { chain: ChainId }) {
  const spec = getChainSpec(chain);
  const fetchTag = useServerFn(getLatestReleaseTag);
  const { data } = useQuery({
    queryKey: [chain, "latest-release"],
    queryFn: () => fetchTag({ data: { chain } }),
    staleTime: 24 * 60 * 60 * 1000, // 1 day
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: spec.kind === "bitcoin",
  });

  const isGeth = spec.kind === "geth";
  const version = data?.tag ?? spec.pinnedVersion;
  const isStale = data?.fallback === true;

  return (
    <section className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="p-6 bg-card/40 border border-border rounded-xl">
        <div className="text-[11px] font-mono text-muted-foreground mb-2 uppercase tracking-widest">
          OS Support
        </div>
        <div className="text-2xl font-mono text-foreground">Ubuntu 22.04 / 24.04</div>
        <p className="text-[10px] text-emerald-500 mt-2 uppercase tracking-widest">
          Fresh LTS install · amd64
        </p>
      </div>
      <div className="p-6 bg-card/40 border border-border rounded-xl">
        <div className="text-[11px] font-mono text-muted-foreground mb-2 uppercase tracking-widest">
          {isGeth ? `${spec.displayName} Geth` : `${spec.displayName} Core`}
        </div>
        <div className="text-2xl font-mono text-foreground">
          {isGeth ? spec.geth?.gethCommit.slice(0, 7) ?? version : version}
        </div>
        <p
          className={`text-[10px] mt-2 uppercase tracking-widest ${
            isStale ? "text-amber-400" : "text-muted-foreground"
          }`}
        >
          {isGeth
            ? `Source commit · ${spec.geth?.sourceRepo.split("/").slice(-2).join("/")}`
            : isStale
              ? "Pinned · GitHub unreachable"
              : "Latest GitHub release · checked daily"}
        </p>
      </div>
      <div className="p-6 bg-card/40 border border-border rounded-xl">
        <div className="text-[11px] font-mono text-muted-foreground mb-2 uppercase tracking-widest">
          Chain footprint
        </div>
        <div className="text-2xl font-mono text-foreground">
          {isGeth ? "~50 GB" : "~5 GB"}
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 uppercase tracking-widest">
          {isGeth ? "Archive, no state pruning" : "Full sync, no pruning"}
        </p>
      </div>
      <div className="p-6 bg-card/40 border border-border rounded-xl">
        <div className="text-[11px] font-mono text-muted-foreground mb-2 uppercase tracking-widest">
          Min droplet
        </div>
        <div className="text-2xl font-mono text-foreground">
          {MIN_CPU} vCPU / {MIN_RAM_GB} GB
        </div>
        <p className="text-[10px] text-amber-400 mt-2 uppercase tracking-widest">
          + {4} GB swap recommended
        </p>
      </div>
    </section>
  );
}
