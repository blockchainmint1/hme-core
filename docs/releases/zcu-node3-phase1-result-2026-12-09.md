# ZCU node3 — Phase 1 result (2026-12-09)

Bobby ran the auditor-approved **node3 Phase 1 only** procedure (node-only gates; BlockScout out of scope). Passed, no rollback.

- Step 1 22:07:01 UTC: backup `/mnt/data/zcu-mainnet/phase1-backup-20261209T220702Z`; geth.orig 50e5f657…bff77, wrapper.orig bc42529e…6145, unit 894c3fb0…d5dd, unit.cat 07f9f54d…6b63, wrapper.new 254febe9…192f. Diff removed only `--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem`; authkey kept. Head 73545 0xffcffa25…efb8 matched node-zcu and rpc.zerochill.com.
- Pool check 22:09:50 UTC: all three AWS node IDs present.
- Step 2 22:10:13 UTC: restart of zcu-mainnet-geth.service only, new PID 2337494 as zcu, executable 50e5f657… unchanged; same four peer IDs (node2, node1 outbound; pool, node-zcu inbound); config unchanged; new block 73546 0x2d4967a5c5d54144a20e54984de3728ae730a4a586ac331d3f74140c2b4d426d matched node-zcu.honest.money and rpc.zerochill.com (independently rechecked by the workspace); no fatal/panic.

Four of five hosts are through Phase 1. Pool, Phase 2, public P2P and economics remain separately gated. Open notes: confirm which endpoint the ZCU mempool host reads; README/wallet docs still point to scan.zerochill.com (stale BlockScout, to be retired).
