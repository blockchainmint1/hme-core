# v0.26.0 Rollout

## Done
- [x] Send To Many proven on regtest (branch feature/send-to-many, commit 0d78229, pushed to GitHub 2026-09-19)
- [x] LWMA-1 patch proven on regtest (node-omni, heights 140-200 bits timeline)
- [x] Checkpoint enforcement proven on regtest (bad-fork-prior-to-checkpoint, healed via reconsiderblock)
- [x] Pool box back on v0.25.2 self-built mining binary, mining restored

## In progress
- [x] PR #3 merged into master (merge commit d393acd, 2026-10-03) — all 3 features in the record
- [x] Mainnet checkpoint 362494 added + regtest test entry dropped, pushed directly to master as 34283d2 (verified live on GitHub 2026-10-03)
- [x] v0.26.0 release/tag recreated — tag now points at 34283d2 (checkpoint commit), verified 2026-10-03. No binaries attached yet.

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

- [ ] v0.26.1: activation block 363,700 (STM + LWMA) baked in, ~Oct 5 2026 ~16:30 UTC
  - [x] Activation heights (363700) + revision 2->1 pushed to master as de8e71c, tag v0.26.1, GitHub release created (2026-10-03)
  - [x] Missing comma in mainnet checkpoint list found — v0.26.1 as tagged cannot build; fix applied on node-omni working copy
  - [ ] Verify local build succeeds on the fixed code, then commit + push master
  - [ ] Move tag v0.26.1 onto the fixed commit (delete tag, re-tag, push), re-create GitHub release
  - [ ] build normal + mining zips on node-omni, attach to release
  - [ ] upgrade owned nodes 1-3 + explorer/mempool/tokens; pool last with mining check
