import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { NodeConfig } from "@/lib/spinner/types";
import { getChainSpec } from "@/lib/spinner/chains";
import { generateConf } from "@/lib/spinner/generate-conf";
import { generateInstallSh } from "@/lib/spinner/generate-install-sh";
import { generateUpdateSh } from "@/lib/spinner/generate-update-sh";
import { generateOneliner } from "@/lib/spinner/generate-oneliner";
import { generateChecklist } from "@/lib/spinner/generate-checklist";
import { generateBuildSh } from "@/lib/spinner/generate-build-sh";
import { CodeBlock } from "./CodeBlock";
import { downloadText } from "@/lib/spinner/download";
import { GENESIS_JSON, STATIC_NODES_JSON, METAMASK } from "@/lib/spinner/zcu";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

function ShortLinkBlock({ config, mode }: { config: NodeConfig; mode: "run" | "save" }) {
  const { session } = useAuth();
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paste, setPaste] = useState<"console" | "cloudinit">("cloudinit");

  const create = async () => {
    setBusy(true);
    try {
      if (!session) throw new Error("Sign in to create an install link");
      const res = await fetch("/api/public/spinner/link", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ ...config, rpcPassword: "LOCAL_RPC_PASSWORD" }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Could not create the short link");
      setUrl(`${window.location.origin}${data.url}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the short link");
    } finally {
      setBusy(false);
    }
  };

  // Hetzner's console keyboard mangles ':', '|', quotes and backslashes on paste,
  // so the command below uses none of them. curl -L follows the http -> https
  // redirect, so the scheme can be dropped entirely.
  const bare = url ?? "";
  const file = mode === "run" ? "/root/spin.sh" : "/root/bootstrap-zcu-node.sh";
  const cmd = url
    ? mode === "run"
      ? `curl -fsSL -o ${file} ${bare}\nsudo bash ${file}`
      : `curl -fsSL -o ${file} ${bare}\nsudo chmod 0700 ${file}`
    : "";

  // Hetzner "Cloud config" (user-data): paste at server creation and the box
  // installs itself on first boot — no console, no pasting into that terminal.
  const cloudInit = url
    ? `#cloud-config\nruncmd:\n  - curl -fsSL -o ${file} ${bare}\n  - bash ${file}`
    : "";

  return (
    <div className="border border-border rounded-lg p-4 bg-background/40">
      <h3 className="text-sm font-medium text-foreground mb-1">
        Hetzner being Hetzner? Skip its console
      </h3>
      <p className="text-xs text-muted-foreground mb-4">
        Hetzner's browser console mangles pastes (colons, pipes, underscores). You
        have two ways around it. Links expire after 24 hours. The node creates its own password locally; your selected password is not stored in the link.
      </p>
      {url ? (
        <div>
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              onClick={() => setPaste("cloudinit")}
              className={`py-2 px-4 rounded-lg border text-[11px] font-bold uppercase tracking-widest transition-colors ${
                paste === "cloudinit"
                  ? "bg-primary text-background border-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              Best: paste at server creation
            </button>
            <button
              type="button"
              onClick={() => setPaste("console")}
              className={`py-2 px-4 rounded-lg border text-[11px] font-bold uppercase tracking-widest transition-colors ${
                paste === "console"
                  ? "bg-primary text-background border-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              Backup: two lines in the console
            </button>
          </div>
          {paste === "cloudinit" ? (
            <>
              <p className="text-xs text-muted-foreground mb-3">
                While creating the server in Hetzner, scroll to{" "}
                <span className="text-foreground font-medium">Cloud config</span> and
                paste this block. The box installs the node by itself on first boot —
                you never open the console. Check progress later on the Monitor.
              </p>
              <CodeBlock code={cloudInit} language="yaml" />
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground mb-3">
                Two plain lines with none of the characters Hetzner mangles. Paste
                line one, press Enter, then paste line two.
              </p>
              <CodeBlock code={cmd} language="curl" />
            </>
          )}
        </div>
      ) : (
        <Button
          type="button"
          onClick={create}
          disabled={busy || !session}
          className="py-2.5 px-5 bg-primary text-background font-bold rounded-lg hover:bg-primary/90 disabled:opacity-60 transition-colors uppercase tracking-widest text-xs"
        >
          {busy ? "Creating…" : session ? "Create short link" : "Sign in for short links"}
        </Button>
      )}
    </div>
  );
}

type TabId = "installer" | "script" | "update" | "build" | "checklist" | "conf";

export function OutputTabs({ config }: { config: NodeConfig }) {
  const spec = getChainSpec(config.chain);
  const isGeth = spec.kind === "geth";

  const bitcoinTabs: { id: TabId; label: string }[] = [
    { id: "installer", label: "Installer" },
    { id: "script", label: "install.sh" },
    { id: "update", label: "update.sh" },
    { id: "build", label: "Build binary" },
    { id: "checklist", label: "Checklist" },
    { id: "conf", label: spec.confName },
  ];

  const gethTabs: { id: TabId; label: string }[] = [
    { id: "installer", label: "Bootstrap" },
    { id: "script", label: "bootstrap.sh" },
    { id: "update", label: "update.sh" },
    { id: "build", label: "Build geth" },
    { id: "checklist", label: "Checklist" },
    { id: "conf", label: "genesis.json" },
  ];

  const TABS = isGeth ? gethTabs : bitcoinTabs;
  const [tab, setTab] = useState<TabId>("installer");

  const oneliner = useMemo(() => generateOneliner(config), [config]);
  const script = useMemo(() => generateInstallSh(config), [config]);
  const update = useMemo(() => generateUpdateSh(config), [config]);
  const build = useMemo(() => generateBuildSh(config), [config]);
  const conf = useMemo(() => generateConf(config), [config]);
  const checklist = useMemo(() => generateChecklist(config), [config]);

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
      <div className="flex border-b border-border bg-background/40 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-5 py-3.5 text-[11px] font-bold uppercase tracking-widest whitespace-nowrap border-b-2 transition-colors ${
              tab === t.id
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6">
        {tab === "installer" && (
          <div className="space-y-5">
            {isGeth ? (
              <>
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-1">Download the staged installer</h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    Run this once on your fresh Ubuntu 22.04 or 24.04 droplet to save the installer,
                    then use the Checklist tab to run and verify one stage at a time. The build stage
                    runs in tmux, so it survives an SSH disconnect and keeps its visible output.
                  </p>
                  <CodeBlock code={oneliner} language="curl" />
                </div>
                <ShortLinkBlock config={config} mode="save" />
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => downloadText("bootstrap-zcu-node.sh", script, "text/x-shellscript")}
                    className="flex-1 py-3 bg-primary text-background font-bold rounded-lg hover:bg-primary/90 transition-colors uppercase tracking-widest text-sm"
                  >
                    Download bootstrap.sh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(oneliner);
                      toast.success("Bootstrap commands copied");
                    }}
                    className="flex-1 py-3 border border-border text-foreground font-bold rounded-lg hover:bg-secondary transition-colors uppercase tracking-widest text-sm"
                  >
                    Copy commands
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-1">Paste-to-shell Installer</h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    Paste into your fresh Ubuntu 22.04 or 24.04 shell. It sends this small config block
                    to the installer endpoint, streams back install.sh, and logs failures on the box at{" "}
                    <span className="text-primary font-mono">/var/log/{spec.shortLower}-spinner-install.log</span>.
                  </p>
                  {spec.officialPeers.length > 0 && (
                    <p className="text-xs text-muted-foreground mb-4">
                      Mainnet builds connect to{" "}
                      <span className="font-mono text-foreground/80">
                        {spec.officialPeers.join(", ")}
                      </span>{" "}
                      out of the box.
                    </p>
                  )}
                  <CodeBlock code={oneliner} language="curl" />
                </div>
                <ShortLinkBlock config={config} mode="run" />
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => downloadText("install.sh", script, "text/x-shellscript")}
                    className="flex-1 py-3 bg-primary text-background font-bold rounded-lg hover:bg-primary/90 transition-colors uppercase tracking-widest text-sm"
                  >
                    Download install.sh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(oneliner);
                      toast.success("Installer commands copied");
                    }}
                    className="flex-1 py-3 border border-border text-foreground font-bold rounded-lg hover:bg-secondary transition-colors uppercase tracking-widest text-sm"
                  >
                    Copy commands
                  </button>
                </div>
                <div className="text-[11px] text-destructive font-mono leading-relaxed bg-destructive/10 border border-destructive/40 rounded-lg p-3">
                  Non-mining nodes only: the official TXC release files are built with mining
                  switched off (no getblocktemplate / submitblock / createauxblock). Never install
                  them on a mining pool box; pools need a separate mining (auxpow) build.
                </div>
                <div className="text-[11px] text-muted-foreground font-mono leading-relaxed bg-background/40 border border-border/50 rounded-lg p-3">
                  TXC v0.26.1 downloads are checked against the verified release SHA256 before installation.
                  Other downloads require an independently verified RELEASE_SHA256; a missing or mismatched checksum stops installation.
                </div>
              </>
            )}
          </div>
        )}

        {tab === "script" && (
          <CodeBlock
            code={script}
            language="bash"
            downloadName={isGeth ? "bootstrap-zcu-node.sh" : "install.sh"}
            downloadMime="text/x-shellscript"
          />
        )}

        {tab === "update" && (
          <div className="space-y-4">
            {isGeth ? (
              <div className="text-xs text-muted-foreground leading-relaxed">
                <p className="mb-2">
                  Pull the latest source commit, rebuild <span className="font-mono text-foreground/80">geth</span>,
                  and restart the systemd service. The datadir, genesis, and auth keys are left untouched.
                </p>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground leading-relaxed">
                <p className="mb-2">
                  <span className="text-foreground font-medium">No, you don't need to wipe the box.</span>{" "}
                  This script swaps the binaries in{" "}
                  <span className="font-mono text-foreground/80">/usr/local/bin</span> in place and
                  leaves your data dir, wallet, and{" "}
                  <span className="font-mono text-foreground/80">texitcoin.conf</span> untouched. It
                  stops the systemd service before the swap and starts it again after.
                </p>
                <p className="mb-2">
                  It honors the same release-mode settings as above — set a specific{" "}
                  <span className="font-mono text-foreground/80">releaseTag</span> (e.g.{" "}
                  <span className="font-mono text-foreground/80">v0.25.2</span>) to pin the upgrade,
                  or leave it blank with the "Install latest" toggle on to grab the newest release.
                </p>
                <p>
                  Re-running <span className="font-mono text-foreground/80">install.sh</span> also
                  works — it's idempotent — but rewrites the conf and re-runs the firewall/systemd
                  steps, which is more than you need for a simple upgrade.
                </p>
              </div>
            )}
            <CodeBlock
              code={update}
              language="bash"
              downloadName="update.sh"
              downloadMime="text/x-shellscript"
            />
          </div>
        )}

        {tab === "build" && (
          <div className="space-y-4">
            {isGeth ? (
              <div className="text-xs text-muted-foreground leading-relaxed space-y-2">
                <p>
                  <span className="text-foreground font-medium">No published release zip for ZCU yet.</span>{" "}
                  Run this on a clean Ubuntu 22.04 or 24.04 amd64 box to build{" "}
                  <span className="font-mono text-foreground/80">zcu-geth</span> from source. It
                  clones <span className="font-mono text-foreground/80">{spec.geth?.sourceRepo}</span>,
                  checks out commit{" "}
                  <span className="font-mono text-foreground/80">{spec.geth?.gethCommit.slice(0, 8)}</span>,
                  runs <span className="font-mono text-foreground/80">make geth</span>, and installs
                  the binary to <span className="font-mono text-foreground/80">{spec.geth?.root}/bin/geth</span>.
                </p>
                <p>
                  The full bootstrap script already does this automatically; use this script only if
                  you want to build separately or rebuild after a source change.
                </p>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground leading-relaxed space-y-2">
                <p>
                  <span className="text-foreground font-medium">
                    No prebuilt zip for the tag you want?
                  </span>{" "}
                  Run this on a clean Ubuntu 22.04 or 24.04 amd64 box (a separate
                  builder VM is ideal — installs ~1 GB of -dev packages). It
                  clones{" "}
                  <span className="font-mono text-foreground/80">
                    {spec.releaseRepo}
                  </span>{" "}
                  at the tag, runs the standard autotools build
                  (<span className="font-mono text-foreground/80">autogen → configure → make</span>),
                  and packages{" "}
                  <span className="font-mono text-foreground/80">{spec.daemonBin}</span>,{" "}
                  <span className="font-mono text-foreground/80">{spec.cliBin}</span>,{" "}
                  <span className="font-mono text-foreground/80">{spec.txBin}</span>, and{" "}
                  <span className="font-mono text-foreground/80">{spec.walletBin}</span>{" "}
                  into a zip with the exact internal layout{" "}
                  <span className="font-mono text-foreground/80">install.sh</span> expects.
                </p>
                <p>
                  Set <span className="font-mono text-foreground/80">RELEASE_TAG</span>{" "}
                  at the top of the script (or leave it blank to build the newest
                  tag in the repo). Compile takes ~5–20 min depending on the box —
                  2 vCPU / 4 GB is the practical floor.
                </p>
                <p>
                  When it's done, upload the zip as a release asset on{" "}
                  <span className="font-mono text-foreground/80">{spec.releaseRepo}</span>{" "}
                  (the script prints the exact{" "}
                  <span className="font-mono text-foreground/80">gh release upload</span>{" "}
                  command). After that, the installer's "Specific tag" or
                  "Install latest" mode picks it up automatically — no further
                  changes to install.sh.
                </p>
              </div>
            )}
            <CodeBlock
              code={build}
              language="bash"
              downloadName={isGeth ? "build-zcu-geth.sh" : "build.sh"}
              downloadMime="text/x-shellscript"
            />
            {!isGeth && (
              <div className="text-[11px] text-muted-foreground font-mono leading-relaxed bg-background/40 border border-border/50 rounded-lg p-3">
                Assumes the upstream tree is a standard Bitcoin-derived autotools
                project (which {spec.short} is, since it's a TXC/Bitcoin Core fork).
                If <span className="text-foreground/80">./autogen.sh</span> or{" "}
                <span className="text-foreground/80">./configure</span> fails,
                check the repo's <span className="text-foreground/80">INSTALL.md</span>{" "}
                for chain-specific configure flags and tweak the script.
              </div>
            )}
          </div>
        )}

        {tab === "checklist" && (
          <ol className="space-y-3">
            {checklist.map((step) => (
              <li
                key={step.id}
                className="border border-border rounded-lg bg-background/40 overflow-hidden"
              >
                <div className="flex items-start gap-3 p-4 border-b border-border/50">
                  <span className="size-6 shrink-0 rounded bg-primary/10 text-primary grid place-items-center text-[11px] font-mono font-bold">
                    {String(step.id).padStart(2, "0")}
                  </span>
                  <div>
                    <h4 className="text-sm font-medium text-foreground">{step.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                  </div>
                </div>
                <CodeBlock code={step.command} className="rounded-none" />
              </li>
            ))}
          </ol>
        )}

        {tab === "conf" && (
          isGeth ? (
            <div className="space-y-4">
              <CodeBlock
                code={GENESIS_JSON}
                language="config/genesis.json"
                downloadName="genesis.json"
              />
              <CodeBlock
                code={STATIC_NODES_JSON}
                language="geth-datadir/static-nodes.json"
                downloadName="static-nodes.json"
              />
              <CodeBlock
                code={conf}
                language="config"
                downloadName="zcu-config-notes.txt"
              />
              <CodeBlock
                code={METAMASK}
                language="network config"
                downloadName="zcu-metamask.txt"
              />
            </div>
          ) : (
            <CodeBlock
              code={conf}
              language="conf"
              downloadName={spec.confName}
              downloadMime="text/plain"
            />
          )
        )}
      </div>
    </div>
  );
}
