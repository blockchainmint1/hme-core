import type { NodeConfig } from "./types";
import { getChainSpec, releaseUrl, zipFilename } from "./chains";
import { generateConf } from "./generate-conf";
import { generateSystemd } from "./generate-systemd";
import { generateInstallSh } from "./generate-install-sh";


export interface ChecklistStep {
  id: number;
  title: string;
  description: string;
  command: string;
}

export function generateChecklist(c: NodeConfig): ChecklistStep[] {
  const spec = getChainSpec(c.chain);
  if (spec.kind === "geth") {
    return generateZcuChecklist(c);
  }
  return generateBitcoinChecklist(c);
}

function generateZcuChecklist(c: NodeConfig): ChecklistStep[] {
  const spec = getChainSpec(c.chain);
  const g = spec.geth!;
  const root = c.zcuDataDir || g.root;
  const steps: ChecklistStep[] = [];

  const stage = (title: string, description: string, name: string, command?: string) => {
    steps.push({
      id: steps.length + 1,
      title,
      description,
      command: command ?? `sudo bash /root/bootstrap-zcu-node.sh ${name}`,
    });
  };

  steps.push({
    id: 1,
    title: "Write the bootstrap script onto the droplet",
    description:
      "Paste this whole block once. It creates /root/bootstrap-zcu-node.sh so every later stage can be run by name — nothing needs to be uploaded by scp.",
    command: `sudo tee /root/bootstrap-zcu-node.sh > /dev/null <<'ZCU_BOOTSTRAP_EOF'
${generateInstallSh(c)}
ZCU_BOOTSTRAP_EOF
sudo chmod 0700 /root/bootstrap-zcu-node.sh
ls -l /root/bootstrap-zcu-node.sh`,
  });

  stage("Preflight, packages, and firewall", `Installs the base tools, shows disk/RAM, and opens ${g.p2pPort}/tcp+udp.`, "preflight");

  stage("Install and verify Go", `Installs Go ${g.goVersion} and prints the installed version.`, "go");
  stage(
    "Build zcu-geth in the background (survives SSH drops)",
    `The compile can take 5–20 minutes. No tmux — the build detaches with nohup and you follow the plain log, which renders correctly in the DigitalOcean web console.`,
    "build",
    `sudo rm -f /var/log/zcu-build.log
sudo bash -c 'setsid nohup bash /root/bootstrap-zcu-node.sh build > /var/log/zcu-build.log 2>&1 < /dev/null & echo "build started, pid $!"'

# Follow it (Ctrl-C stops watching, not the build):
tail -f /var/log/zcu-build.log

# Check whether it is still going:
pgrep -af 'bootstrap-zcu-node.sh build' || echo "build finished or stopped"

# Confirm the binary before moving on:
ls -lh ${root}/bin/geth && ${root}/bin/geth version`,
  );

  stage("Create the zcu user and layout", `Creates ${root} and assigns it to the dedicated '${g.user}' system user.`, "layout");
  stage("Initialize genesis, peers, and certificates", `Writes all canonical network files inline and initializes chain ID ${g.chainId}.`, "network");
  stage(c.systemd ? "Install and start the service" : "Write the launch script", c.systemd ? `Creates ${g.service}.service, enables autostart, and launches geth.` : "Writes the configured geth launch script.", "service");
  stage("Verify service, RPC, and logs", `Prints service state, recent logs, block height, and any startup failure.`, "verify");
  if (c.enableCaddy && c.caddyDomain.trim()) {
    stage(
      "Expose the RPC publicly over HTTPS",
      `Installs Caddy, gets a Let's Encrypt cert for ${c.caddyDomain.trim()}, and reverse-proxies HTTP + WebSocket RPC${c.rpcPassword ? " behind basic auth" : " (no auth — anyone can call it)"}. Point the A record at this box first.`,
      "expose",
    );
  }

  return steps;
}

function generateBitcoinChecklist(c: NodeConfig): ChecklistStep[] {
  const spec = getChainSpec(c.chain);
  const dataDir = c.dedicatedUser ? spec.dataDirSystem : spec.dataDirUser;
  const runUser = c.dedicatedUser ? spec.user : "$USER";
  const conf = `${dataDir}/${spec.confName}`;
  const cli = `sudo -u ${runUser} ${spec.cliBin} -datadir=${dataDir} -conf=${conf} -rpcport=${c.rpcPort}`;
  const ZIP = zipFilename(spec, spec.pinnedVersion);
  const URL = releaseUrl(spec, spec.pinnedVersion);
  const steps: ChecklistStep[] = [];

  steps.push({
    id: 1,
    title: "Confirm a fresh Ubuntu 22.04 or 24.04 box",
    description:
      "This wizard targets a FRESH, blank Ubuntu install. Verify the OS, version, and architecture before continuing.",
    command: `. /etc/os-release && echo "OS: $PRETTY_NAME" && echo "Arch: $(dpkg --print-architecture)"
# Expected: Ubuntu 22.04 or 24.04, amd64`,
  });

  steps.push({
    id: steps.length + 1,
    title: "Install apt dependencies",
    description:
      `Pulls runtime libraries ${spec.displayName} Core needs. Package sonames differ between 22.04 and 24.04 — this picks the right ones automatically.`,
    command: `. /etc/os-release
if [ "$VERSION_ID" = "22.04" ]; then
  BOOST="libboost-system1.74.0 libboost-filesystem1.74.0 libboost-thread1.74.0"; FMT="libfmt8"
else
  BOOST="libboost-system1.83.0 libboost-filesystem1.83.0 libboost-thread1.83.0"; FMT="libfmt9"
fi
sudo apt-get update && sudo apt-get install -y --no-install-recommends \
  unzip curl ca-certificates \
  libevent-2.1-7 $BOOST $FMT libsqlite3-0 libzmq5`,
  });

  if (c.dedicatedUser) {
    steps.push({
      id: steps.length + 1,
      title: "Create dedicated system user",
      description: `Runs the daemon as an unprivileged '${spec.user}' user with its own data dir.`,
      command: `sudo useradd --system --create-home --home-dir ${dataDir} --shell /usr/sbin/nologin ${spec.user}
sudo install -d -o ${spec.user} -g ${spec.user} -m 0750 ${dataDir}`,
    });
  } else {
    steps.push({
      id: steps.length + 1,
      title: "Create data directory",
      description: `${spec.displayName} uses ${spec.dataDirUser} by default.`,
      command: `mkdir -p ${dataDir}`,
    });
  }

  steps.push({
    id: steps.length + 1,
    title: `Download release ${ZIP}`,
    description: "Prebuilt Ubuntu 22.04 binaries from the official GitHub release.",
    command: `curl -fsSL -o /tmp/${ZIP} ${URL}`,
  });

  steps.push({
    id: steps.length + 1,
    title: "Install binaries to /usr/local/bin",
    description: `Unpacks ${spec.daemonBin}, ${spec.cliBin}, ${spec.txBin}, ${spec.walletBin}.`,
    command: `cd /tmp && unzip -o ${ZIP} -d ${spec.shortLower}-unpacked
sudo install -m 0755 ${spec.shortLower}-unpacked/archive/artifacts/usr/local/bin/${spec.daemonBin} /usr/local/bin/
sudo install -m 0755 ${spec.shortLower}-unpacked/archive/artifacts/usr/local/bin/${spec.cliBin} /usr/local/bin/
sudo install -m 0755 ${spec.shortLower}-unpacked/archive/artifacts/usr/local/bin/${spec.txBin} /usr/local/bin/
sudo install -m 0755 ${spec.shortLower}-unpacked/archive/artifacts/usr/local/bin/${spec.walletBin} /usr/local/bin/`,
  });

  steps.push({
    id: steps.length + 1,
    title: `Write ${spec.confName}`,
    description: `Drop the generated config into ${conf}.${spec.officialPeers.length ? ` On mainnet this includes the official seed peers (${spec.officialPeers.join(", ")}).` : ""}`,
    command: `sudo tee ${conf} > /dev/null <<'CHAIN_CONF'
${generateConf(c)}
CHAIN_CONF
${c.dedicatedUser ? `sudo chown ${spec.user}:${spec.user} ${conf}
sudo chmod 0640 ${conf}` : ""}`.trim(),
  });

  if (c.systemd) {
    steps.push({
      id: steps.length + 1,
      title: "Install systemd unit",
      description: `Autostarts ${spec.service} on boot and restarts on failure.`,
      command: `sudo tee /etc/systemd/system/${spec.service}.service > /dev/null <<'CHAIN_UNIT'
${generateSystemd(c)}
CHAIN_UNIT
sudo systemctl daemon-reload`,
    });
  }

  if (c.ufw) {
    steps.push({
      id: steps.length + 1,
      title: "Open P2P port in UFW",
      description: `Allows incoming peer connections on ${c.p2pPort}/tcp. RPC stays loopback-only. NOTE: cloud providers (DigitalOcean, AWS, GCP, Hetzner) run a SEPARATE cloud firewall in front of the VM — you must also allow ${c.p2pPort}/tcp inbound in the provider's control panel, or UFW won't see the traffic.`,
      command: `sudo ufw allow ${c.p2pPort}/tcp`,
    });
  }

  steps.push({
    id: steps.length + 1,
    title: c.systemd ? "Start the service" : "Start the daemon",
    description: c.systemd
      ? "Enables and launches via systemd."
      : `Launches ${spec.daemonBin} in daemon mode.`,
    command: c.systemd
      ? `sudo systemctl enable --now ${spec.service}
sudo systemctl status ${spec.service} --no-pager`
      : `sudo -u ${runUser} ${spec.daemonBin} -daemon -datadir=${dataDir} -conf=${dataDir}/${spec.confName}`,
  });

  steps.push({
    id: steps.length + 1,
    title: "Verify the node is syncing",
    description:
      `getblockchaininfo prints chain, headers, and blocks counters. Heads-up: ${spec.daemonBin} only opens its RPC port AFTER all startup phases finish. On a fresh box this can take a few minutes — until 'init message: Done loading' shows in journalctl, RPC calls will time out.`,
    command: `# Tail the log until you see 'Done loading' (Ctrl-C when it appears)
sudo journalctl -u ${spec.service} -f | grep -m1 "Done loading"
${cli} getblockchaininfo`,
  });

  if (spec.publicRpcUrl) {
    steps.push({
      id: steps.length + 1,
      title: "Optional: sanity-check the public RPC",
      description: `Confirms ${spec.publicRpcUrl} is up. Requires valid RPC credentials from the ${spec.displayName} team — this does NOT replace your own node, it just verifies the public endpoint responds.`,
      command: `curl -s -u RPC_USER:RPC_PASS ${spec.publicRpcUrl} \\
  -H 'content-type: text/plain' \\
  --data '{"jsonrpc":"1.0","id":"t","method":"getblockchaininfo","params":[]}'`,
    });
  }

  return steps;
}
