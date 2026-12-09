# ZCU Phase 2 refresh — results (2026-12-09, 22:47–22:49 UTC)

Read-only; nothing changed. Four of five hosts returned; pool pending.

| Host | Binary (Phase 1 original) | Build | rootkey | authkey | Head | Peers |
|---|---|---|---|---|---|---|
| node-zcu 165.232.175.40 (zcu-geth.service) | 92e2c7cd…73bd | a877cbb2 | absent | present | 73566 0x2e7611a0… | 3: node1, pool, node3 (all outbound) |
| node3 10.7.36.88 | 50e5f657…ff77 | 0060dcca | absent | present | 73566 0x2e7611a0… | 4 |
| node2 10.7.16.154 | 50e5f657…ff77 | 0060dcca | absent | present | 73566 0x2e7611a0… | 4 (all inbound) |
| node1 10.7.3.195 | 50e5f657…ff77 | 0060dcca | absent | present | 73567 0x2be7573e… | 4 |

All: syncing false, chain 90031273 legacy config with required wallet 0xe3aa…bdfe, no fatal/panic in 60 min.

**node-zcu "STOP: unexpected binary" is a script error, not a finding.** The refresh only listed the AWS (50e5f657) and pool (3b90e83a) hashes; node-zcu's recorded original is 92e2c7cd…73bd / a877cbb2 (node-zcu Phase 1 refresh and result). Its running hash matches that record.

node-zcu shows three peers (node1, pool, node3 by ID) — same as its Phase 1 set, which never included a direct node2 link.

The 172.31.32.109 run (ZCU mempool explorer host) correctly found no geth; it is not one of the five.

Pool refresh outstanding.
