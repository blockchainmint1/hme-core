# ZCU node3 — Phase 1 result (2026-12-09)

Bobby ran the auditor-approved **node3 Phase 1 only** procedure (node-only gates; BlockScout out of scope). Passed, no rollback.

- Step 1 22:07:01 UTC: backup `/mnt/data/zcu-mainnet/phase1-backup-20261209T220702Z`; geth.orig 50e5f657…bff77, wrapper.orig bc42529e…6145, unit 894c3fb0…d5dd, unit.cat 07f9f54d…6b63, wrapper.new 254febe9…192f. Diff removed only `--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem`; authkey kept. Head 73545 0xffcffa25…efb8 matched node-zcu and rpc.zerochill.com.
- Pool check 22:09:50 UTC: all three AWS node IDs present.
- Step 2 22:10:13 UTC: restart of zcu-mainnet-geth.service only, new PID 2337494 as zcu, executable 50e5f657… unchanged; same four peer IDs (node2, node1 outbound; pool, node-zcu inbound); config unchanged; new block 73546 0x2d4967a5c5d54144a20e54984de3728ae730a4a586ac331d3f74140c2b4d426d matched node-zcu.honest.money and rpc.zerochill.com (independently rechecked by the workspace); no fatal/panic.

Four of five hosts are through Phase 1. Pool, Phase 2, public P2P and economics remain separately gated. Open notes: confirm which endpoint the ZCU mempool host reads; README/wallet docs still point to scan.zerochill.com (stale BlockScout, to be retired).

## Auditor acceptance (22:12 UTC)
Node3 Phase 1 accepted; 4 of 5 hosts done, no partition. Pool gates: find real launcher (wrapper vs inline flags → daemon-reload + unit backup), baseline binary 3b90e83a…, zcu user, both cert options, mining flags `--mine --miner.threads 1 --miner.etherbase 0xe3Aa…Bdfe`; three outbound peers node1/node2/node3; Yiimp connected, shares accepted, last submitted block, where Yiimp runs. After restart: active ≤60s, rootkey gone, authkey+mining flags present, hash unchanged, three peers ≤10 min, eth.mining true and scrypt_createAuxBlock answering ≤2 min, Yiimp shares again, a block mined by 0xe3aa…bdfe ≤15 min matching node1/node2/node-zcu, config unchanged, no fatal/panic. If no block but aux work and shares flow: hold and report, don't roll back. Then Phase 2 with release binary 5549e78a….
