import type { Network } from "./types";

export type ChainId = "txc" | "isk" | "zcu";

export interface ChainSpec {
  id: ChainId;
  short: string; // TXC / ISK / ZCU
  shortLower: string; // txc
  displayName: string; // TEXITcoin / Iskander Coin / Zero Chill Units
  kind: "bitcoin" | "geth";
  binPrefix: string; // texitcoin
  daemonBin: string; // texitcoind
  cliBin: string; // texitcoin-cli
  txBin: string;
  walletBin: string;
  service: string; // texitcoind
  user: string; // texitcoin
  dataDirSystem: string; // /var/lib/texitcoin
  dataDirUser: string; // $HOME/.texitcoin
  confName: string; // texitcoin.conf
  defaultMoniker: string;
  ports: Record<Network, { p2p: number; rpc: number }>;
  releaseRepo: string; // blockchainmint1/texitcoin
  zipPrefix: string; // 'txc-amd' → {zipPrefix}-ubuntu22-vX.Y.Z.zip
  pinnedVersion: string; // reviewed release — fallback when GitHub is unreachable
  officialPeers: string[]; // host:port
  officialPeerIps: string[]; // ip:port — may be empty
  publicRpcUrl: string;
  peerDomain: string; // texitcoin.org — used in commentary
  blockExplorer: string; // chain explorer URL
  // Geth-style chains (ZCU) use these instead of the Bitcoin fields above.
  geth?: {
    root: string;
    user: string;
    service: string;
    p2pPort: number;
    httpPort: number;
    wsPort: number;
    authRpcPort: number;
    chainId: number;
    networkId: number;
    goVersion: string;
    gethVersion: string;
    gethCommit: string;
    sourceRepo: string;
    mirrorRepo: string;
    publicRpc: string;
    explorer: string;
    requiredCoinbase: string;
    symbol: string;
    peers: { name: string; public: string; private: string; discovery: boolean }[];
    enodes: Record<string, string>;
  };
  comingSoon?: boolean;
}

export const CHAIN_SPECS: Record<ChainId, ChainSpec> = {
  txc: {
    id: "txc",
    short: "TXC",
    shortLower: "txc",
    displayName: "TEXITcoin",
    kind: "bitcoin",
    binPrefix: "texitcoin",
    daemonBin: "texitcoind",
    cliBin: "texitcoin-cli",
    txBin: "texitcoin-tx",
    walletBin: "texitcoin-wallet",
    service: "texitcoind",
    user: "texitcoin",
    dataDirSystem: "/var/lib/texitcoin",
    dataDirUser: "$HOME/.texitcoin",
    confName: "texitcoin.conf",
    defaultMoniker: "txc-node-01",
    ports: {
      mainnet: { p2p: 15740, rpc: 15739 },
      testnet: { p2p: 25740, rpc: 25739 },
    },
    releaseRepo: "blockchainmint1/texitcoin",
    zipPrefix: "txc-amd",
    pinnedVersion: "v0.26.2",
    officialPeers: [
      "node1.texitcoin.org:15740",
      "node2.texitcoin.org:15740",
      "node3.texitcoin.org:15740",
      "node-txc.honest.money:15740",
    ],
    officialPeerIps: [
      "34.197.46.139:15740",
      "52.72.210.251:15740",
      "62.238.37.66:15740",
      "157.230.248.194:15740",
    ],
    publicRpcUrl: "https://rpc.texitcoin.org",
    peerDomain: "texitcoin.org",
    blockExplorer: "https://explorer.texitcoin.org",
  },
  isk: {
    id: "isk",
    short: "ISK",
    shortLower: "isk",
    displayName: "Iskander Coin",
    kind: "bitcoin",
    binPrefix: "iskandercoin",
    daemonBin: "iskandercoind",
    cliBin: "iskandercoin-cli",
    txBin: "iskandercoin-tx",
    walletBin: "iskandercoin-wallet",
    service: "iskandercoind",
    user: "iskandercoin",
    dataDirSystem: "/var/lib/iskandercoin",
    dataDirUser: "$HOME/.iskandercoin",
    confName: "iskandercoin.conf",
    defaultMoniker: "isk-node-01",
    // User confirmed: same as TXC for now.
    ports: {
      mainnet: { p2p: 15740, rpc: 15739 },
      testnet: { p2p: 25740, rpc: 25739 },
    },
    releaseRepo: "blockchainmint1/iskandercoin",
    zipPrefix: "isk-amd",
    // Will be overridden at runtime by the GitHub "latest release" lookup
    // (see release.functions.ts). v0.1.0 is just a stand-in for the StatStrip
    // tile if the API is unreachable.
    pinnedVersion: "v1.1.2",
    officialPeers: [
      "node1.iskandercoin.com:15740",
      "node2.iskandercoin.com:15740",
      "node3.iskandercoin.com:15740",
    ],
    officialPeerIps: [],
    publicRpcUrl: "https://rpc.iskandercoin.com",
    peerDomain: "iskandercoin.com",
    blockExplorer: "https://explorer.iskandercoin.com",
  },
  zcu: {
    id: "zcu",
    short: "ZCU",
    shortLower: "zcu",
    displayName: "Zero Chill Units",
    kind: "geth",
    // Bitcoin-style fields below are not used for geth; kept for type safety.
    binPrefix: "zcu",
    daemonBin: "geth",
    cliBin: "geth",
    txBin: "geth",
    walletBin: "geth",
    service: "zcu-geth",
    user: "zcu",
    dataDirSystem: "/mnt/data/zcu-mainnet",
    dataDirUser: "$HOME/.zcu",
    confName: "zcu.conf",
    defaultMoniker: "zcu-node-01",
    ports: {
      mainnet: { p2p: 31347, rpc: 8747 },
      testnet: { p2p: 41347, rpc: 8747 },
    },
    releaseRepo: "blockchainmint1/hme-zcu-geth",
    zipPrefix: "zcu-amd",
    pinnedVersion: "v1.10.26-zcu-review2",
    officialPeers: [],
    officialPeerIps: [
      "34.203.169.66:31347",
      "34.204.141.211:31347",
      "52.54.211.140:31347",
      "165.232.175.40:31347",
    ],
    publicRpcUrl: "https://node-zcu.honest.money",
    peerDomain: "zerochill.com",
    blockExplorer: "https://mempool.zerochill.com",
    geth: {
      root: "/mnt/data/zcu-mainnet",
      user: "zcu",
      service: "zcu-geth",
      p2pPort: 31347,
      httpPort: 8747,
      wsPort: 8748,
      authRpcPort: 8751,
      chainId: 90031273,
      networkId: 90031273,
      goVersion: "1.21.13",
      gethVersion: "1.10.26-zcu-review2",
      gethCommit: "a73df0087d8175b743e42a71a3b95533cea1f7fc",
      sourceRepo: "https://github.com/blockchainmint1/hme-zcu-geth",
      mirrorRepo: "https://github.com/blockchainmint1/zcu-geth",
      publicRpc: "https://node-zcu.honest.money",
      explorer: "https://mempool.zerochill.com",
      requiredCoinbase: "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
      symbol: "ZCU",
      peers: [
        { name: "node1", public: "34.203.169.66", private: "10.7.3.195", discovery: true },
        { name: "node2", public: "34.204.141.211", private: "10.7.16.154", discovery: true },
        { name: "node3", public: "52.54.211.140", private: "10.7.36.88", discovery: true },
        { name: "node-zcu", public: "165.232.175.40", private: "165.232.175.40", discovery: false },
      ],
      enodes: {
        node2:
          "enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b",
        node3:
          "enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e",
        node1:
          "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1",
        "node-zcu":
          "enode://f13c4ee48d08956c5efad61395774cce99cf15a5323d2524b415c3e5ef857c05eb3d0b0d6b62b97644982cf1a8d2961248eea826f87bc0499d7d871900c9ee1b",
      },
    },
  },
};

export const CHAIN_ORDER: ChainId[] = ["txc", "isk", "zcu"];

export function getChainSpec(id: ChainId): ChainSpec {
  return CHAIN_SPECS[id];
}

export function zipFilename(spec: ChainSpec, version: string): string {
  return `${spec.zipPrefix}-ubuntu22-${version}.zip`;
}

export function releaseUrl(spec: ChainSpec, version: string): string {
  return `https://github.com/${spec.releaseRepo}/releases/download/${version}/${zipFilename(spec, version)}`;
}
