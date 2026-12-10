// Canonical Zero Chill Units (ZCU) mainnet facts for the reviewed public client.
// Certificate-gated peering was removed in v1.10.26-zcu-review2.

export const ZCU = {
  networkName: "Zero Chill Units Mainnet",
  symbol: "ZCU",
  chainId: 90031273,
  networkId: 90031273,
  genesisHash: "0x5955f084185288486e2917322958294b47e4a94156f4d02bbb918dfdadcd515a",
  gethVersion: "1.10.26-zcu-review2",
  gethCommit: "a73df0087d8175b743e42a71a3b95533cea1f7fc",
  goVersion: "go1.21.13",
  sourceRepo: "https://github.com/blockchainmint1/hme-zcu-geth",
  mirrorRepo: "https://github.com/blockchainmint1/zcu-geth",
  publicRpc: "https://node-zcu.honest.money",
  explorer: "https://mempool.zerochill.com",
  p2pPort: 31347,
  httpPort: 8747,
  wsPort: 8748,
  authRpcPort: 8751,
  root: "/mnt/data/zcu-mainnet",
  user: "zcu",
  service: "zcu-geth",
  requiredCoinbase: "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
  peers: [
    { name: "node1", public: "34.203.169.66", private: "10.7.3.195", discovery: true },
    { name: "node2", public: "34.204.141.211", private: "10.7.16.154", discovery: true },
    { name: "node3", public: "52.54.211.140", private: "10.7.36.88", discovery: true },
    { name: "node-zcu", public: "165.232.175.40", private: "165.232.175.40", discovery: false },
  ],
  enodes: {
    node1: "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1",
    node2: "enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b",
    node3: "enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e",
    "node-zcu": "enode://f13c4ee48d08956c5efad61395774cce99cf15a5323d2524b415c3e5ef857c05eb3d0b0d6b62b97644982cf1a8d2961248eea826f87bc0499d7d871900c9ee1b",
  },
} as const;

export const ZCU_RELEASE = {
  tag: "v1.10.26-zcu-review2",
  url: "https://github.com/blockchainmint1/hme-zcu-geth/releases/download/v1.10.26-zcu-review2/geth",
  sha256: "5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0",
} as const;

export const GENESIS_JSON = `{
  "config": {
    "chainId": 90031273,
    "homesteadBlock": 0,
    "eip150Block": 0,
    "eip155Block": 0,
    "eip158Block": 0,
    "byzantiumBlock": 0,
    "constantinopleBlock": 0,
    "petersburgBlock": 0,
    "istanbulBlock": 0,
    "berlinBlock": 0,
    "londonBlock": 0,
    "scrypt": {
      "requiredCoinbaseAddress": "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
      "requiredCoinbaseActivationHeight": 1
    }
  },
  "nonce": "0x0000000000000000",
  "timestamp": "0x0",
  "extraData": "0x5a4355204d61696e6e6574202d205a65726f204368696c6c20556e697473",
  "gasLimit": "0x1c9c380",
  "difficulty": "0x1",
  "mixHash": "0x0000000000000000000000000000000000000000000000000000000000000000",
  "coinbase": "0x0000000000000000000000000000000000000000",
  "alloc": {},
  "number": "0x0",
  "gasUsed": "0x0",
  "parentHash": "0x0000000000000000000000000000000000000000000000000000000000000000"
}`;

export const STATIC_NODES_JSON = `[
  "${ZCU.enodes.node1}@34.203.169.66:31347",
  "${ZCU.enodes.node2}@34.204.141.211:31347",
  "${ZCU.enodes.node3}@52.54.211.140:31347",
  "${ZCU.enodes["node-zcu"]}@165.232.175.40:31347?discport=0"
]`;

export const METAMASK = `Add Zero Chill Units as a custom network in MetaMask:

1. Open MetaMask → click the network dropdown → "Add network" → "Add a network manually".
2. Enter these values exactly:

   Network name:        Zero Chill Units Mainnet
   New RPC URL:         https://node-zcu.honest.money
   Chain ID:            90031273
   Currency symbol:     ZCU
   Block explorer URL:  https://mempool.zerochill.com

3. Tap Save. MetaMask will fetch the chain ID from the RPC.

Notes:
- Do not put a username/password in the RPC URL.
- No peer certificates are required by the reviewed public client.
- For Rabby, Rainbow, or other EVM wallets, the same values work identically.`;
