import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getNodeProbe } from "@/lib/node-probe.functions";
import { Button } from "@/components/ui/button";

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 last:border-0">
      <span className="text-mono-label text-muted-foreground">{k}</span>
      <span className="text-right text-sm text-foreground">{v}</span>
    </div>
  );
}

export function NodeProbe() {
  const probe = useServerFn(getNodeProbe);
  const { data, isFetching, refetch, error } = useQuery({
    queryKey: ["node_probe"],
    queryFn: () => probe(),
    refetchOnWindowFocus: false,
  });

  return (
    <section id="node" className="mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-mono-label text-muted-foreground">Live node</p>
          <h2 className="mt-2 text-2xl font-semibold">What we are actually running</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Read straight off the TXC node over RPC.
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? "Probing…" : "Re-probe"}
        </Button>
      </div>

      {error ? (
        <p className="panel mt-8 p-5 text-sm text-destructive">
          Could not reach the node: {(error as Error).message}
        </p>
      ) : !data ? (
        <p className="mt-8 text-sm text-muted-foreground">Probing node…</p>
      ) : !data.reachable ? (
        <p className="panel mt-8 p-5 text-sm text-destructive">
          Node unreachable{data.error ? `: ${data.error}` : "."}
        </p>
      ) : (
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="panel p-5">
            <h3 className="text-mono-label text-brass">Versions</h3>
            <div className="mt-3">
              <Row k="Subversion" v={data.subversion ?? "—"} />
              <Row k="Omni Core" v={data.omniVersion ?? "—"} />
              <Row k="Chain" v={data.chain ?? "—"} />
              <Row
                k="Height"
                v={data.blocks != null ? data.blocks.toLocaleString() : "—"}
              />
              <Row
                k="Omni parsed to"
                v={data.omniBlock != null ? data.omniBlock.toLocaleString() : "—"}
              />
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="text-mono-label text-brass">Send To Many</h3>
            <div className="mt-3">
              <Row
                k="omni_sendtomany"
                v={
                  data.supportsSendToMany === true
                    ? "available"
                    : data.supportsSendToMany === false
                      ? "missing"
                      : "unknown"
                }
              />
              <Row
                k="Completed activations"
                v={data.activations.length ? data.activations.join(", ") : "none"}
              />
              <Row
                k="Pending activations"
                v={data.pendingActivations.length ? data.pendingActivations.join(", ") : "none"}
              />
            </div>
            {data.supportsSendToMany === false ? (
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Confirmed: this build has no Send To Many transaction type, so every token
                payout is one transaction per recipient.
              </p>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
