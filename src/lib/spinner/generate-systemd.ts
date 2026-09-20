import type { NodeConfig } from "./types";
import { getChainSpec } from "./chains";

export function generateSystemd(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  if (spec.kind === "geth") {
    const g = spec.geth!;
    const root = c.zcuDataDir || g.root;
    return `[Unit]
Description=ZCU Mainnet Geth
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${g.user}
Group=${g.user}
WorkingDirectory=${root}
Environment=HOME=${root}
ExecStart=${root}/bin/start-mainnet-geth.sh
Restart=on-failure
RestartSec=10
LimitNOFILE=1048576
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
`;
  }
  const user = c.dedicatedUser ? spec.user : "$USER";
  const home = c.dedicatedUser ? spec.dataDirSystem : spec.dataDirUser;
  return `[Unit]
Description=${spec.displayName} daemon (${c.moniker})
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
User=${user}
Group=${user}
ExecStart=/usr/local/bin/${spec.daemonBin} -daemon -datadir=${home} -conf=${home}/${spec.confName} -pid=${home}/${spec.daemonBin}.pid
PIDFile=${home}/${spec.daemonBin}.pid
Restart=on-failure
RestartSec=10
TimeoutStopSec=120
# Bitcoin-derived daemons open a fd per peer + per leveldb file — default 1024 is not enough.
LimitNOFILE=65536
PrivateTmp=true
ProtectSystem=full
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
`;
}
