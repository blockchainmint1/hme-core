import type { NodeConfig } from "@/lib/spinner/types";
import { getChainSpec } from "@/lib/spinner/chains";
import { CodeBlock } from "./CodeBlock";

interface CommandGroup {
  title: string;
  description: string;
  commands: { label: string; cmd: string }[];
}

export function CommonCommands({ config }: { config: NodeConfig }) {
  const spec = getChainSpec(config.chain);
  if (spec.kind === "geth") {
    return <ZcuCommands config={config} />;
  }
  return <BitcoinCommands config={config} />;
}

function ZcuCommands({ config }: { config: NodeConfig }) {
  const spec = getChainSpec(config.chain);
  const g = spec.geth!;
  const root = config.zcuDataDir || g.root;
  const svc = g.service;
  const httpPort = g.httpPort;
  const p2pPort = g.p2pPort;

  const rpc = (method: string, params: string = "[]") =>
    `curl -s -X POST -H 'content-type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"${method}","params":${params}}' http://127.0.0.1:${httpPort}`;

  const groups: CommandGroup[] = [
    {
      title: "Service control",
      description: `Start, stop, restart, and inspect the ${svc} systemd unit.`,
      commands: [
        { label: "Status", cmd: `sudo systemctl status ${svc} --no-pager` },
        { label: "Start", cmd: `sudo systemctl start ${svc}` },
        { label: "Stop", cmd: `sudo systemctl stop ${svc}` },
        { label: "Restart", cmd: `sudo systemctl restart ${svc}` },
        { label: "Enable on boot", cmd: `sudo systemctl enable ${svc}` },
        { label: "Disable on boot", cmd: `sudo systemctl disable ${svc}` },
      ],
    },
    {
      title: "Logs",
      description: "Tail journald output and geth logs.",
      commands: [
        { label: "Follow journal", cmd: `sudo journalctl -u ${svc} -f` },
        { label: "Last 200 lines", cmd: `sudo journalctl -u ${svc} -n 200 --no-pager` },
        { label: "Geth logs", cmd: `sudo tail -f ${root}/logs/geth.log 2>/dev/null || sudo ls ${root}/logs/` },
        { label: "Errors only", cmd: `sudo journalctl -u ${svc} -n 200 --no-pager | grep -iE "error|warn|fatal" | tail -50` },
      ],
    },
    {
      title: "Chain & sync",
      description: "Check sync progress, block height, and network info.",
      commands: [
        { label: "Block number", cmd: `${rpc("eth_blockNumber")} | jq '.result'` },
        { label: "Syncing", cmd: `${rpc("eth_syncing")} | jq '.result'` },
        { label: "Chain ID", cmd: `${rpc("net_version")} | jq '.result'` },
        { label: "Node info", cmd: `${rpc("admin_nodeInfo")} | jq '.result | {name, enode, protocols}'` },
        { label: "Network peers", cmd: `${rpc("net_peerCount")} | jq '.result'` },
      ],
    },
    {
      title: "Peers",
      description: "Inspect and manage peer connections.",
      commands: [
        { label: "Peer list", cmd: `${rpc("admin_peers")} | jq '.result[] | {enode, network, protocols}'` },
        { label: "Peer count", cmd: `${rpc("net_peerCount")} | jq '.result'` },
        { label: "Add peer", cmd: `${rpc("admin_addPeer", "[\"enode://...@host:${p2pPort}\"]")}` },
        { label: "Remove peer", cmd: `${rpc("admin_removePeer", "[\"enode://...@host:${p2pPort}\"]")}` },
      ],
    },
    {
      title: "Mining / AuxPoW",
      description: "Scrypt merged-mining RPC namespace. Requires the scrypt API to be enabled.",
      commands: [
        { label: "Create aux block", cmd: `${rpc("scrypt_createAuxBlock")}` },
        { label: "Submit aux block", cmd: `${rpc("scrypt_submitAuxBlock", "[\"WORK_ID\",\"HEADER_HASH\",\"SEAL_HASH\"]")}` },
        { label: "Coinbase address", cmd: `echo "Required coinbase: ${g.requiredCoinbase}"` },
      ],
    },
    {
      title: "Maintenance",
      description: "Upgrades, graceful shutdown, and disk usage.",
      commands: [
        { label: "Geth version", cmd: `${root}/bin/geth version` },
        { label: "Disk usage", cmd: `sudo du -sh ${root}/geth-datadir` },
        { label: "Graceful stop", cmd: `${rpc("admin_stopRPC")} # or: sudo systemctl stop ${svc}` },
      ],
    },
    {
      title: "Firewall (UFW)",
      description: "Inspect and adjust the inbound P2P rule.",
      commands: [
        { label: "Status", cmd: "sudo ufw status numbered" },
        { label: "Allow P2P", cmd: `sudo ufw allow ${p2pPort}/tcp && sudo ufw allow ${p2pPort}/udp` },
        { label: "Remove P2P rule", cmd: `sudo ufw delete allow ${p2pPort}` },
      ],
    },
  ];

  return (
    <section className="mt-16">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-xs font-bold text-primary uppercase tracking-widest">
          3. Day-to-day Commands
        </h2>
        <div className="h-px flex-1 bg-border" />
      </div>
      <p className="text-sm text-muted-foreground mb-6 max-w-3xl">
        Common commands for operating your ZCU node after install. All snippets target the loopback
        HTTP RPC on port {httpPort}.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {groups.map((g) => (
          <details
            key={g.title}
            className="bg-card border border-border rounded-xl p-5 group"
          >
            <summary className="cursor-pointer list-none flex items-start justify-between gap-3 -m-1 p-1 rounded hover:bg-foreground/[0.02]">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-foreground mb-1">{g.title}</h3>
                <p className="text-xs text-muted-foreground">{g.description}</p>
              </div>
              <span className="text-muted-foreground text-xs font-mono mt-1 shrink-0 transition-transform group-open:rotate-90">
                ▶
              </span>
            </summary>
            <div className="space-y-3 mt-4">
              {g.commands.map((c) => (
                <div key={c.label}>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1">
                    {c.label}
                  </div>
                  <CodeBlock code={c.cmd} language="shell" />
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

function BitcoinCommands({ config }: { config: NodeConfig }) {
  const spec = getChainSpec(config.chain);
  const dataDir = config.dedicatedUser ? spec.dataDirSystem : spec.dataDirUser;
  const runUser = config.dedicatedUser ? spec.user : "$USER";
  const svc = spec.service;
  const conf = `${dataDir}/${spec.confName}`;
  const cli = `sudo -u ${runUser} ${spec.cliBin} -datadir=${dataDir} -conf=${conf} -rpcport=${config.rpcPort}`;
  const peers = spec.officialPeers;
  const peerIps = spec.officialPeerIps;

  const groups: CommandGroup[] = [
    {
      title: "Service control",
      description: `Start, stop, restart, and inspect the ${svc} systemd unit.`,
      commands: [
        { label: "Status", cmd: `sudo systemctl status ${svc} --no-pager` },
        { label: "Start", cmd: `sudo systemctl start ${svc}` },
        { label: "Stop", cmd: `sudo systemctl stop ${svc}` },
        { label: "Restart", cmd: `sudo systemctl restart ${svc}` },
        { label: "Enable on boot", cmd: `sudo systemctl enable ${svc}` },
        { label: "Disable on boot", cmd: `sudo systemctl disable ${svc}` },
      ],
    },
    {
      title: "Logs",
      description: "Tail journald output and the daemon's debug.log.",
      commands: [
        { label: "Follow journal", cmd: `sudo journalctl -u ${svc} -f` },
        { label: "Last 200 lines", cmd: `sudo journalctl -u ${svc} -n 200 --no-pager` },
        { label: "Tail debug.log", cmd: `sudo tail -f ${dataDir}/debug.log` },
        {
          label: "Errors only",
          cmd: `sudo grep -iE "error|warning" ${dataDir}/debug.log | tail -50`,
        },
      ],
    },
    {
      title: "Chain & sync",
      description: "Check sync progress, block height, and network info.",
      commands: [
        { label: "Blockchain info", cmd: `${cli} getblockchaininfo` },
        { label: "Current block count", cmd: `${cli} getblockcount` },
        { label: "Best block hash", cmd: `${cli} getbestblockhash` },
        { label: "Network info", cmd: `${cli} getnetworkinfo` },
        { label: "Mempool info", cmd: `${cli} getmempoolinfo` },
        { label: "Uptime (seconds)", cmd: `${cli} uptime` },
      ],
    },
    {
      title: "Peers",
      description: "Inspect and manage peer connections.",
      commands: [
        { label: "Connection count", cmd: `${cli} getconnectioncount` },
        { label: "Peer list (summary)", cmd: `${cli} getpeerinfo | jq '.[] | {addr, subver, synced_blocks}'` },
        { label: "Add a peer", cmd: `${cli} addnode "host:${config.p2pPort}" add` },
        { label: "Disconnect a peer", cmd: `${cli} disconnectnode "host:${config.p2pPort}"` },
      ],
    },
    {
      title: "Wallet (basic)",
      description: "Common wallet operations. Back up wallet.dat before doing anything destructive.",
      commands: [
        { label: "List wallets", cmd: `${cli} listwallets` },
        { label: "Create wallet", cmd: `${cli} createwallet "main"` },
        { label: "New address", cmd: `${cli} -rpcwallet=main getnewaddress` },
        { label: "Balance", cmd: `${cli} -rpcwallet=main getbalance` },
        { label: "List transactions", cmd: `${cli} -rpcwallet=main listtransactions "*" 20` },
        {
          label: "Backup wallet",
          cmd: `${cli} -rpcwallet=main backupwallet ${dataDir}/wallet-backup-$(date +%F).dat`,
        },
      ],
    },
    {
      title: "Wallet (import keys / seed)",
      description:
        "Import an existing WIF private key, an HD seed (BIP32 xprv), or restore from a wallet.dat backup. importprivkey / sethdseed will rescan the chain (slow on a fresh node — wait for sync first, or pass false to skip and rescan later).",
      commands: [
        {
          label: "Create a fresh wallet to import into (disable auto keypool)",
          cmd: `${cli} createwallet "imported" false false "" false false true`,
        },
        {
          label: "Load an existing wallet (if not already loaded)",
          cmd: `${cli} loadwallet "imported"`,
        },
        {
          label: "Unlock wallet (only if encrypted) — 600s",
          cmd: `${cli} -rpcwallet=imported walletpassphrase "YOUR_PASSPHRASE" 600`,
        },
        {
          label: "Import a WIF private key (rescans chain — can take a while)",
          cmd: `${cli} -rpcwallet=imported importprivkey "YOUR_WIF_KEY_HERE" "label" true`,
        },
        {
          label: "Import a WIF without rescan (fast — run rescanblockchain later)",
          cmd: `${cli} -rpcwallet=imported importprivkey "YOUR_WIF_KEY_HERE" "label" false`,
        },
        {
          label: "Set HD seed from existing xprv (BIP32 extended private key)",
          cmd: `${cli} -rpcwallet=imported sethdseed true "YOUR_XPRV_HERE"`,
        },
        {
          label: "Import many keys at once (bulk, atomic)",
          cmd: `${cli} -rpcwallet=imported importmulti '[{"scriptPubKey":{"address":"ADDRESS"},"timestamp":"now","keys":["WIF1","WIF2"]}]' '{"rescan":true}'`,
        },
        {
          label: "Import a watch-only address (no spending)",
          cmd: `${cli} -rpcwallet=imported importaddress "ADDRESS_HERE" "label" true`,
        },
        {
          label: "Rescan chain from a height (after a no-rescan import)",
          cmd: `${cli} -rpcwallet=imported rescanblockchain 0`,
        },
        {
          label: "Restore from a wallet.dat backup (stop daemon first!)",
          cmd: `sudo systemctl stop ${svc}
sudo mkdir -p ${dataDir}/wallets/restored
sudo cp /path/to/wallet-backup.dat ${dataDir}/wallets/restored/wallet.dat
sudo chown -R ${runUser}:${runUser} ${dataDir}/wallets/restored
sudo systemctl start ${svc}
${cli} loadwallet "restored"`,
        },
        {
          label: "Dump a WIF for an address (for backup / migration)",
          cmd: `${cli} -rpcwallet=imported dumpprivkey "ADDRESS_HERE"`,
        },
        {
          label: "Dump entire wallet to a human-readable file",
          cmd: `${cli} -rpcwallet=imported dumpwallet ${dataDir}/wallet-dump-$(date +%F).txt`,
        },
        {
          label: "Verify import: list addresses + balances in this wallet",
          cmd: `${cli} -rpcwallet=imported listaddressgroupings && ${cli} -rpcwallet=imported getbalances`,
        },
      ],
    },
    {
      title: "Maintenance",
      description: "Upgrades, config reloads, and a graceful shutdown.",
      commands: [
        { label: "Edit config", cmd: `sudo nano ${conf}` },
        { label: "Reload after config change", cmd: `sudo systemctl restart ${svc}` },
        { label: "Graceful stop (RPC)", cmd: `${cli} stop` },
        { label: "Disk usage", cmd: `sudo du -sh ${dataDir}` },
        { label: "Binary version", cmd: `${spec.daemonBin} --version` },
      ],
    },
    {
      title: "Firewall (UFW)",
      description: "Inspect and adjust the inbound P2P rule.",
      commands: [
        { label: "Status", cmd: "sudo ufw status numbered" },
        { label: "Allow P2P", cmd: `sudo ufw allow ${config.p2pPort}/tcp` },
        { label: "Remove P2P rule", cmd: `sudo ufw delete allow ${config.p2pPort}/tcp` },
      ],
    },
    ...(peers.length ? [{
      title: "Sync troubleshooting",
      description:
        "Use this when the daemon is running but block height isn't moving. Runs through the usual suspects: DNS, outbound reachability, peer count, and manual peer injection.",
      commands: [
        {
          label: "Are we actually connected to peers?",
          cmd: `${cli} getpeerinfo | jq 'length' && ${cli} getconnectioncount`,
        },
        {
          label: "Headers vs blocks (is it just slow, or stuck?)",
          cmd: `${cli} getblockchaininfo | jq '{chain, headers, blocks, verificationprogress, initialblockdownload}'`,
        },
        {
          label: "Resolve the official seed hostnames",
          cmd: peers.map((p: string) => `getent hosts ${p.split(":")[0]}`).join(" && "),
        },
        {
          label: `Test outbound to :${config.p2pPort} (need nc: apt-get install -y netcat-openbsd)`,
          cmd: peers.map(
            (p: string) => `nc -vz -w 5 ${p.split(":")[0]} ${p.split(":")[1]}`,
          ).join("\n"),
        },
        ...(peerIps.length ? [{
          label: "Force-add the seed peers by IP (bypasses DNS)",
          cmd: peerIps.map((ip: string) => `${cli} addnode "${ip}" onetry`).join("\n"),
        },
        {
          label: `Persist IP peers into ${spec.confName} and restart`,
          cmd: `sudo tee -a ${conf} > /dev/null <<'EOF'
${peerIps.map((ip: string) => `addnode=${ip}`).join("\n")}
EOF
sudo systemctl restart ${svc}`,
        }] : []),
        {
          label: "Tail debug.log for peer / handshake errors",
          cmd: `sudo tail -n 200 ${dataDir}/debug.log | grep -iE "peer|connect|handshake|version|ban|disconnect" | tail -50`,
        },
        {
          label: "Handshake stuck: show recent network events",
          cmd: `sudo tail -n 500 ${dataDir}/debug.log | grep -iE "trying connection|connected|send version|receive version|version message|verack|handshake|disconnect|socket|checksum|magic|invalid|ban|misbehav|headers" | tail -100`,
        },
        {
          label: "Added-node connection status",
          cmd: `${cli} getaddednodeinfo true`,
        },
        {
          label: "Turn on verbose P2P logging, then restart",
          cmd: `printf '\n# Temporary sync debugging\ndebug=net\n' | sudo tee -a ${conf}
sudo systemctl restart ${svc}
sudo journalctl -u ${svc} -n 80 --no-pager`,
        },
        {
          label: "Check UFW status + default policies (inactive = nothing blocked)",
          cmd: 'sudo ufw status verbose || echo "ufw not installed"',
        },
        {
          label: "Check old node config for auth keys / shared secrets",
          cmd: `sudo grep -iEn "authkey|networkid|networkmagic|sharedkey|nodekey|privkey|secret" ${spec.dataDirSystem}/${spec.confName} /etc/${spec.binPrefix}/${spec.confName} ${spec.dataDirUser}/${spec.confName} 2>/dev/null || echo "no auth-style keys found"`,
        },
        {
          label: "Look for network magic / wrong-network errors in debug.log",
          cmd: `sudo grep -iE "messagestart|wrong network|invalid header|bad magic|checksum|peer=.*disconnect|protocol" ${dataDir}/debug.log | tail -50`,
        },
        {
          label: "Binary version (compare against your old/working node)",
          cmd: `${spec.daemonBin} --version && ${spec.cliBin} --version`,
        },
        {
          label: "Protocol version this node advertises",
          cmd: `${cli} getnetworkinfo | jq '{version, subversion, protocolversion, localrelay, networkactive}'`,
        },
      ],
    }] : []),
  ];

  return (
    <section className="mt-16">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-xs font-bold text-primary uppercase tracking-widest">
          3. Day-to-day Commands
        </h2>
        <div className="h-px flex-1 bg-border" />
      </div>
      <p className="text-sm text-muted-foreground mb-6 max-w-3xl">
        Common commands for operating your node after install. All snippets are pre-filled with the
        data dir and user from your config above — copy and paste as needed.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {groups.map((g) => (
          <details
            key={g.title}
            className="bg-card border border-border rounded-xl p-5 group"
          >
            <summary className="cursor-pointer list-none flex items-start justify-between gap-3 -m-1 p-1 rounded hover:bg-foreground/[0.02]">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-foreground mb-1">{g.title}</h3>
                <p className="text-xs text-muted-foreground">{g.description}</p>
              </div>
              <span className="text-muted-foreground text-xs font-mono mt-1 shrink-0 transition-transform group-open:rotate-90">
                ▶
              </span>
            </summary>
            <div className="space-y-3 mt-4">
              {g.commands.map((c) => (
                <div key={c.label}>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1">
                    {c.label}
                  </div>
                  <CodeBlock code={c.cmd} language="shell" />
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
