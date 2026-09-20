import type { NodeConfig, Network } from "@/lib/spinner/types";
import { getChainSpec } from "@/lib/spinner/chains";
import { generateRpcPassword } from "@/lib/spinner/password";
import { Toggle } from "./Toggle";

interface Props {
  config: NodeConfig;
  setConfig: (updater: (prev: NodeConfig) => NodeConfig) => void;
}

const inputCls =
  "w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-primary transition-colors font-mono text-sm";
const labelCls = "block text-[11px] font-medium text-muted-foreground uppercase tracking-widest mb-2";

export function ConfigForm({ config, setConfig }: Props) {
  const spec = getChainSpec(config.chain);
  const setNetwork = (network: Network) => {
    setConfig((p) => ({
      ...p,
      network,
      p2pPort: spec.ports[network].p2p,
      rpcPort: spec.ports[network].rpc,
    }));
  };

  const regenPassword = () => {
    setConfig((p) => ({ ...p, rpcPassword: generateRpcPassword(32) }));
  };

  const setUseOfficialPeers = (v: boolean) => {
    setConfig((p) => ({
      ...p,
      useOfficialPeers: v,
      addnodes: v ? spec.officialPeers.join("\n") : "",
    }));
  };

  return (
    <div className="bg-card border border-border rounded-xl p-6 space-y-5">
      <h2 className="text-xs font-bold text-primary uppercase tracking-widest">
        1. Node Configuration
      </h2>

      <div>
        <label className={labelCls}>Node Moniker</label>
        <input
          type="text"
          value={config.moniker}
          onChange={(e) => setConfig((p) => ({ ...p, moniker: e.target.value }))}
          placeholder="txc-node-01"
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Network</label>
        <div className="grid grid-cols-2 gap-2">
          {(["mainnet", "testnet"] as Network[]).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNetwork(n)}
              className={`px-3 py-2 rounded-lg border text-xs font-mono uppercase tracking-widest transition-colors ${
                config.network === n
                  ? "border-primary text-primary bg-primary/10"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {spec.kind === "geth" ? (
        <>
          <div>
            <label className={labelCls}>Data directory</label>
            <input
              type="text"
              value={config.zcuDataDir}
              onChange={(e) => setConfig((p) => ({ ...p, zcuDataDir: e.target.value }))}
              placeholder="/mnt/data/zcu-mainnet"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>P2P Port</label>
              <input
                type="number"
                value={spec.geth!.p2pPort}
                disabled
                className={`${inputCls} opacity-60 cursor-not-allowed`}
              />
            </div>
            <div>
              <label className={labelCls}>HTTP RPC Port</label>
              <input
                type="number"
                value={spec.geth!.httpPort}
                disabled
                className={`${inputCls} opacity-60 cursor-not-allowed`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Sync mode</label>
              <select
                value={config.zcuSyncMode}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, zcuSyncMode: e.target.value as NodeConfig["zcuSyncMode"] }))
                }
                className={inputCls}
              >
                <option value="full">full</option>
                <option value="snap">snap</option>
                <option value="light">light</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Chain ID</label>
              <input
                type="text"
                value={spec.geth!.chainId}
                disabled
                className={`${inputCls} opacity-60 cursor-not-allowed`}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>HTTP API namespaces</label>
            <input
              type="text"
              value={config.zcuHttpApi}
              onChange={(e) => setConfig((p) => ({ ...p, zcuHttpApi: e.target.value }))}
              placeholder="eth,net,web3,debug,txpool,admin,scrypt"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>WS API namespaces</label>
            <input
              type="text"
              value={config.zcuWsApi}
              onChange={(e) => setConfig((p) => ({ ...p, zcuWsApi: e.target.value }))}
              placeholder="eth,net,web3,debug,txpool,admin,scrypt"
              className={inputCls}
            />
          </div>

          <div className="pt-3 space-y-2 border-t border-border/50">
            <Toggle
              label="Auto-detect public IP (--nat extip)"
              hint="Fetches this box's public IP at launch so peers outside the VPC can dial back."
              checked={config.zcuAutoExtIp}
              onChange={(v) => setConfig((p) => ({ ...p, zcuAutoExtIp: v }))}
            />
            <Toggle
              label="Configure UFW firewall"
              hint={`Opens ${spec.geth!.p2pPort}/tcp+udp for peers. HTTP RPC stays loopback-only.`}
              checked={config.ufw}
              onChange={(v) => setConfig((p) => ({ ...p, ufw: v }))}
            />
            <Toggle
              label="Install systemd service (autostart)"
              hint="zcu-geth starts on boot and restarts on failure."
              checked={config.systemd}
              onChange={(v) => setConfig((p) => ({ ...p, systemd: v }))}
            />
            <Toggle
              label={`Create ${config.swapSizeGB} GB swap file`}
              hint="Recommended for any droplet under 8 GB RAM — keeps the Go linker alive during build and geth alive during sync."
              checked={config.enableSwap}
              onChange={(v) => setConfig((p) => ({ ...p, enableSwap: v }))}
            />
            <Toggle
              label="Expose RPC publicly (Caddy HTTPS + basic auth)"
              hint="Adds an optional final 'expose' stage to the script: installs Caddy, gets a Let's Encrypt cert, and reverse-proxies the geth HTTP + WebSocket RPC. Geth stays bound to 127.0.0.1."
              checked={config.enableCaddy}
              onChange={(v) => setConfig((p) => ({ ...p, enableCaddy: v }))}
            />
            {config.enableCaddy && (
              <div className="pl-3 space-y-3 pt-1">
                <div>
                  <label className={labelCls}>Public RPC hostname</label>
                  <input
                    type="text"
                    value={config.caddyDomain}
                    onChange={(e) => setConfig((p) => ({ ...p, caddyDomain: e.target.value }))}
                    placeholder="node-zcu.honest.money"
                    className={inputCls}
                  />
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    A-record this hostname to the droplet's IPv4 <em>before</em> running the expose
                    stage, or Let's Encrypt can't issue the cert.
                  </p>
                </div>
                <div>
                  <label className={labelCls}>Let's Encrypt contact email</label>
                  <input
                    type="text"
                    value={config.caddyEmail}
                    onChange={(e) => setConfig((p) => ({ ...p, caddyEmail: e.target.value }))}
                    placeholder="admin@zerochill.com"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Basic auth user</label>
                    <input
                      type="text"
                      value={config.rpcUser}
                      onChange={(e) => setConfig((p) => ({ ...p, rpcUser: e.target.value }))}
                      placeholder="zcu"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Basic auth password</label>
                    <input
                      type="text"
                      value={config.rpcPassword}
                      onChange={(e) => setConfig((p) => ({ ...p, rpcPassword: e.target.value }))}
                      placeholder="leave blank for an open endpoint"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>P2P Port</label>
              <input
                type="number"
                value={config.p2pPort}
                onChange={(e) => setConfig((p) => ({ ...p, p2pPort: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>RPC Port</label>
              <input
                type="number"
                value={config.rpcPort}
                onChange={(e) => setConfig((p) => ({ ...p, rpcPort: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>RPC User</label>
            <input
              type="text"
              value={config.rpcUser}
              onChange={(e) => setConfig((p) => ({ ...p, rpcUser: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>RPC Password</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={config.rpcPassword}
                onChange={(e) => setConfig((p) => ({ ...p, rpcPassword: e.target.value }))}
                placeholder="click GENERATE for a strong password"
                className={inputCls}
              />
              <button
                type="button"
                onClick={regenPassword}
                className="px-3 py-2 bg-secondary hover:bg-secondary/70 text-foreground rounded-lg text-[11px] font-mono uppercase tracking-widest transition-colors shrink-0"
              >
                Generate
              </button>
            </div>
          </div>

          <div className="pt-3 space-y-2 border-t border-border/50">
            <Toggle
              label="Transaction index (txindex)"
              hint="Required for full historical txid lookups. Disabled when pruning."
              checked={config.txindex && !config.pruning}
              disabled={config.pruning}
              onChange={(v) => setConfig((p) => ({ ...p, txindex: v }))}
            />
            <Toggle
              label="Enable pruning"
              hint="Trims old blocks to save disk. Incompatible with txindex."
              checked={config.pruning}
              onChange={(v) => setConfig((p) => ({ ...p, pruning: v, txindex: v ? false : p.txindex }))}
            />
            {config.pruning && (
              <div className="pl-3">
                <label className={labelCls}>Prune target ({config.pruneSizeMB} MB)</label>
                <input
                  type="range"
                  min={550}
                  max={50000}
                  step={50}
                  value={config.pruneSizeMB}
                  onChange={(e) => setConfig((p) => ({ ...p, pruneSizeMB: Number(e.target.value) }))}
                  className="w-full accent-primary"
                />
              </div>
            )}
            <Toggle
              label={`Dedicated '${spec.user}' system user`}
              hint={`Runs the ${spec.displayName} daemon under an unprivileged user with its own data dir.`}
              checked={config.dedicatedUser}
              onChange={(v) => setConfig((p) => ({ ...p, dedicatedUser: v }))}
            />
            <Toggle
              label="Configure UFW firewall"
              hint={`Opens ${config.p2pPort}/tcp for peers. RPC stays loopback-only.`}
              checked={config.ufw}
              onChange={(v) => setConfig((p) => ({ ...p, ufw: v }))}
            />
            <Toggle
              label="Install systemd service (autostart)"
              hint={`${spec.daemonBin} starts on boot and restarts on failure.`}
              checked={config.systemd}
              onChange={(v) => setConfig((p) => ({ ...p, systemd: v }))}
            />
            <Toggle
              label={`Create ${config.swapSizeGB} GB swap file`}
              hint={`Recommended for any droplet under 8 GB RAM — keeps ${spec.daemonBin} alive through IBD instead of getting OOM-killed.`}
              checked={config.enableSwap}
              onChange={(v) => setConfig((p) => ({ ...p, enableSwap: v }))}
            />
            <Toggle
              label="Expose RPC publicly (Caddy HTTPS + basic auth)"
              hint="Installs Caddy, gets a Let's Encrypt cert, fronts the RPC port. RPC password is never sent in cleartext over the open internet. Requires a public DNS name pointing at this box."
              checked={config.enableCaddy}
              onChange={(v) => setConfig((p) => ({ ...p, enableCaddy: v }))}
            />
            <Toggle
              label="Add this node to the Monitor"
              hint="After install, drops the reporting agent on the box so the node posts its health (version, height, peers, disk, Send To Many) to Monitor → Node Reports now and every 15 minutes. Best-effort — failure does not abort install. Sends nothing private."
              checked={config.phoneHome}
              onChange={(v) => setConfig((p) => ({ ...p, phoneHome: v }))}
            />
            {config.enableCaddy && (
              <div className="pl-3 space-y-3">
                <div>
                  <label className={labelCls}>Public RPC hostname</label>
                  <input
                    type="text"
                    value={config.caddyDomain}
                    onChange={(e) => setConfig((p) => ({ ...p, caddyDomain: e.target.value }))}
                    placeholder="rpc.example.com"
                    className={inputCls}
                  />
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    A-record this hostname to the box's IPv4 <em>before</em> running the install, or
                    Let's Encrypt won't be able to issue the cert.
                  </p>
                </div>
                <div>
                  <label className={labelCls}>Let's Encrypt contact email</label>
                  <input
                    type="text"
                    value={config.caddyEmail}
                    onChange={(e) => setConfig((p) => ({ ...p, caddyEmail: e.target.value }))}
                    placeholder="admin@example.com"
                    className={inputCls}
                  />
                </div>
              </div>
            )}
            <Toggle
              label="Install latest release from GitHub"
              hint="Installer queries the GitHub API at install time and grabs the newest release (incl. pre-releases) with a matching ubuntu22/ubuntu24 asset. Falls back to the pinned version if the API is unreachable."
              checked={config.installLatest && !config.releaseTag.trim()}
              disabled={!!config.releaseTag.trim()}
              onChange={(v) => setConfig((p) => ({ ...p, installLatest: v }))}
            />
            <div className="pt-2">
              <label className={labelCls}>Specific release tag (optional)</label>
              <input
                type="text"
                value={config.releaseTag}
                onChange={(e) => setConfig((p) => ({ ...p, releaseTag: e.target.value }))}
                placeholder="e.g. v0.25.2 — leave empty to use pinned/latest above"
                className={inputCls}
              />
              <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
                Pulls the GitHub Release for this exact tag (devs build &amp; ship from tags before
                merging to master). Must have a <span className="font-mono">ubuntu22</span>/
                <span className="font-mono">ubuntu24</span> <span className="font-mono">.zip</span>{" "}
                asset attached. Overrides the toggle above.
              </p>
            </div>
            <div className="pt-2">
              <label className={labelCls}>Custom zip URL (optional, overrides everything)</label>
              <input
                type="text"
                value={config.customZipUrl}
                onChange={(e) => setConfig((p) => ({ ...p, customZipUrl: e.target.value }))}
                placeholder={`https://github.com/.../releases/download/vX.Y.Z/${spec.zipPrefix}-ubuntu22-vX.Y.Z.zip`}
                className={inputCls}
              />
              <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
                Paste a direct download URL to a prebuilt{" "}
                <span className="font-mono">.zip</span> containing{" "}
                <span className="font-mono">archive/artifacts/usr/local/bin/{spec.daemonBin}</span> (+{" "}
                <span className="font-mono">{spec.cliBin}</span>, <span className="font-mono">{spec.txBin}</span>,{" "}
                <span className="font-mono">{spec.walletBin}</span>). Works with any host — GitHub release
                assets, S3, your own server. <span className="text-amber-400">A branch URL like{" "}
                <span className="font-mono">/tree/&lt;branch&gt;</span> won't work</span> — that's
                source code, not a built binary. Your dev must cut a Release (or upload the zip
                somewhere) first.
              </p>
            </div>
          </div>

          <details className="group pt-3 border-t border-border/50">
            <summary className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest cursor-pointer hover:text-foreground transition-colors list-none flex items-center gap-2 select-none">
              <span className="text-[10px] group-open:rotate-90 transition-transform inline-block">▶</span>
              Advanced Settings
            </summary>
            <div className="pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>dbcache (MB)</label>
                  <input
                    type="number"
                    value={config.dbCacheMB}
                    onChange={(e) => setConfig((p) => ({ ...p, dbCacheMB: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Max connections</label>
                  <input
                    type="number"
                    value={config.maxConnections}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, maxConnections: Number(e.target.value) }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`${labelCls} mb-0`}>addnode peers (one per line)</label>
                  {spec.id === "txc" && (
                    <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                      <span className="size-1.5 rounded-full bg-emerald-400" />
                      node1 ✓ node2 ✓ node3 ✓
                    </div>
                  )}
                </div>
                <div className="mb-2">
                  <Toggle
                    label={`Use official ${spec.displayName} seed peers`}
                    hint={
                      spec.officialPeers.length
                        ? `Prefills ${spec.officialPeers.join(", ")}. Mainnet only.`
                        : `No official seed peers configured for ${spec.displayName} yet.`
                    }
                    checked={config.useOfficialPeers}
                    onChange={setUseOfficialPeers}
                  />
                </div>
                <textarea
                  rows={3}
                  value={config.addnodes}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, addnodes: e.target.value, useOfficialPeers: false }))
                  }
                  placeholder="node1.texitcoin.org&#10;node2.texitcoin.org"
                  className={`${inputCls} resize-y`}
                />
              </div>
              <div>
                <label className={labelCls}>Extra rpcallowip (comma or newline)</label>
                <textarea
                  rows={2}
                  value={config.extraRpcAllowIp}
                  onChange={(e) => setConfig((p) => ({ ...p, extraRpcAllowIp: e.target.value }))}
                  placeholder="10.0.0.0/24"
                  className={`${inputCls} resize-y`}
                />
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
