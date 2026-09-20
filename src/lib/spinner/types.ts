export type Network = "mainnet" | "testnet";

import type { ChainId } from "./chains";
import { getChainSpec } from "./chains";

export interface NodeConfig {
  chain: ChainId;
  moniker: string;
  network: Network;
  p2pPort: number;
  rpcPort: number;
  rpcUser: string;
  rpcPassword: string;
  txindex: boolean;
  pruning: boolean;
  pruneSizeMB: number;
  ufw: boolean;
  systemd: boolean;
  dedicatedUser: boolean;
  dbCacheMB: number;
  maxConnections: number;
  useOfficialPeers: boolean;
  addnodes: string;
  extraRpcAllowIp: string;
  installLatest: boolean;
  releaseTag: string;
  customZipUrl: string;
  enableSwap: boolean;
  swapSizeGB: number;
  enableCaddy: boolean;
  caddyDomain: string;
  caddyEmail: string;
  phoneHome: boolean; // POST node info to the spinner's watcher on install
  // ZCU (geth) specific
  zcuDataDir: string;
  zcuAutoExtIp: boolean;
  zcuHttpApi: string;
  zcuWsApi: string;
  zcuSyncMode: "full" | "snap" | "light";
}

export function defaultConfigForChain(chain: ChainId): NodeConfig {
  const spec = getChainSpec(chain);
  return {
    chain,
    moniker: spec.defaultMoniker,
    network: "mainnet",
    p2pPort: spec.ports.mainnet.p2p,
    rpcPort: spec.ports.mainnet.rpc,
    rpcUser: `${spec.shortLower}_admin`,
    rpcPassword: "",
    txindex: true,
    pruning: false,
    pruneSizeMB: 5000,
    ufw: true,
    systemd: true,
    dedicatedUser: true,
    dbCacheMB: 450,
    maxConnections: 125,
    useOfficialPeers: true,
    addnodes: spec.officialPeers.join("\n"),
    extraRpcAllowIp: "",
    installLatest: false,
    releaseTag: "",
    customZipUrl: "",
    enableSwap: true,
    swapSizeGB: 4,
    enableCaddy: false,
    caddyDomain: "",
    caddyEmail: "",
    phoneHome: true,
    zcuDataDir: spec.geth?.root ?? "/mnt/data/zcu-mainnet",
    zcuAutoExtIp: true,
    zcuHttpApi: "eth,net,web3,debug,txpool,admin,scrypt",
    zcuWsApi: "eth,net,web3,debug,txpool,admin,scrypt",
    zcuSyncMode: "full",
  };
}

export const defaultConfig: NodeConfig = defaultConfigForChain("txc");

// Minimum recommended droplet/VM specs — learned the hard way:
// 1 CPU / 2 GB RAM = dbcache thrashes, IBD stalls, occasional OOM-kill.
// 2 vCPU / 4 GB RAM is the floor that runs txindex + sync + RPC comfortably.
export const MIN_CPU = 2;
export const MIN_RAM_GB = 4;
