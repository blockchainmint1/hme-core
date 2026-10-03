# v0.26.0 Rollout

## Done
- [x] Send To Many proven on regtest (branch feature/send-to-many, commit 0d78229, pushed to GitHub 2026-09-19)
- [x] LWMA-1 patch proven on regtest (node-omni, heights 140-200 bits timeline)
- [x] Checkpoint enforcement proven on regtest (bad-fork-prior-to-checkpoint, healed via reconsiderblock)
- [x] Pool box back on v0.25.2 self-built mining binary, mining restored

## In progress
- [x] PR #3 merged into master (merge commit d393acd, 2026-10-03) — all 3 features in the record
- [ ] Fix the checkpoint edit on node-omni (first attempt only removed the test entry — 0x-prefixed hash broke the regex; commit 44f474f was local-only and never pushed) and push to master (push failed: token rejected — retry with same token, mint a new one if invalid)
- [ ] Delete + recreate the v0.26.0 release/tag on the fixed master (first release went out pointing at code with only the regtest test checkpoint, no binaries published, nobody built from it)

## Blocked / later
- [ ] Test yiimp per-block difficulty on testnet before pool upgrade (pool project rule)
- [ ] Upgrade quiet nodes (node1, node2, node3, node-txc, node-mempool) after release exists
- [ ] Upgrade pool last at a quiet time, MINING_REQUIRED=1 canary gate
- [ ] Contact 6 outside operators, pick real activation heights (placeholder 999999999 until then)
- [ ] Message to TEXITcoin developer: broken v0.25.2 download (no mining RPCs) + request separate mining-ready v0.26.0 download
- [ ] Decide: type 7 support for newer address type (only legacy receivers work today)
- [ ] Pool daemon auto-restart (systemd unit); rotate node1 install-paste RPC password
- [ ] Pionex: remove public 15739/0.0.0.0/0 rule, upgrade v0.25.1 -> v0.25.2 at quiet time
- [ ] Watch for first TXC block stamped /honest.money/; confirm stratum picked up coinbase change
- [ ] Check whether 100.26.246.45 / 3.81.34.55 are in the AWS account; consider survey from node2/node3
