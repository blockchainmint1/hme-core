export const CHAIN_CONTENT = {
  TXC: {
    name: 'TEXITcoin', version: 'v0.26.2', reviewed: '29 November 2026', status: 'Released · fleet upgrades recorded',
    summary: 'Scrypt merged mining with the Omni token layer. Send To Many and per-block difficulty are live; v0.26.2 corrects token accounting after the November exploit.',
    next: 'Security and resilience follow-ups',
    nextDetail: 'CI and regression coverage, node-auth review, address indexing and newer checkpoints. Bridge reconciliation is a separate service gate; its completion is not verified here.',
    source: 'https://github.com/blockchainmint1/texitcoin',
    facts: [['Client', 'Core 0.26.2 · Omni 1.0.0'], ['Difficulty', 'LWMA-1 · 60-block window'], ['Activation', 'Send To Many + LWMA: block 364,100'], ['Token correction', 'Retroactive recount · no new activation height'], ['Token layer', 'Omni · Send To Many supported'], ['Public builds', 'Ubuntu 22.04 / 24.04 · non-mining only']],
  },
  ISK: {
    name: 'Iskander', version: 'v1.1.3', reviewed: '29 November 2026', status: 'Live · activated 4 November 2026',
    summary: 'A Litecoin-style Scrypt merged-mined chain with Omni included. The required mining payout and smoother difficulty activated together at block 125,544.',
    next: 'Omni Send To Many · not installed',
    nextDetail: 'Port and test the TXC bulk-transfer implementation on a private chain first. A newer checkpoint and fleet consolidation remain follow-ups, not scheduled upgrades.',
    source: 'https://github.com/blockchainmint1/iskandercoin',
    facts: [['Client', 'Iskander Core 1.1.3'], ['Target block spacing', '180 seconds · 3 minutes'], ['Difficulty', 'LWMA-1 · 60-block window'], ['Activation', 'Payout + LWMA: block 125,544'], ['Reward per block', '312 ISK'], ['Required mining wallet', 'KLajK41L4iswXWwP3YckFePYRnxWNKCdtc'], ['P2P port', '25366'], ['Wallet derivation path', '969696 (TXC: 696969)'], ['Token layer', 'Omni included · Send To Many not installed']],
  },
  ZCU: {
    name: 'ZeroChill', version: 'v1.10.26-zcu-review2', reviewed: '10 December 2026', status: 'Audited client live on all five servers · 10 Dec 2026',
    summary: 'An Ethereum-style chain secured by Scrypt merged mining. Since 10 December 2026 all five network servers, the mining pool included, run the audited review2 client and no longer need certificates to connect. The reward, cadence and wallet changes are built in but switched off; no activation is scheduled.',
    next: 'Open public peering',
    nextDetail: 'Open the firewalls and pool discovery to outside peers, close SSH and port 8080 on the three AWS nodes, and retire scan.zerochill.com in favour of the ZCU mempool explorer. Economic changes need a separate audit and an announced block height.',
    source: 'https://github.com/blockchainmint1/hme-zcu-geth',
    facts: [['Client', 'Geth v1.10.26-zcu-review2 · a73df008'], ['Chain ID', '90031273'], ['Target block spacing', '180 seconds · 3 minutes'], ['Reward per block', '212 ZCU'], ['Difficulty', 'Legacy 40-block interval'], ['Required mining wallet', '0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe'], ['P2P port', '31347 · TCP and UDP · known peers only until public opening'], ['Peering', 'No certificates required'], ['Economic changes', 'Built in · switched off · not scheduled']],
  },
} as const;
export type ChainCode = keyof typeof CHAIN_CONTENT;
