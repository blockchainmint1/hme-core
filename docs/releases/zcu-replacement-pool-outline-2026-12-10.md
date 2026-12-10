# ZCU replacement pool — auditor review outline

Prepared December 10, 2026. **Preparation only: no host changes, cutover, economics activation or publication is authorized by this document.** Each execution step requires its own auditor and owner approval. The pool move precedes economics testing and activation.

## Recorded starting point, not a fresh inventory

- Replacement: `hme_pool_clean`, instance `i-0ba4b574e2154e5a1`, hostname `ip-172-31-37-58`, public IPv4 `3.93.12.78`.
- At 04:11 UTC it ran a sync-only ZCU source build with SHA-256 `53b01e23be39442c3037a1cf9db5cb97bf0c0f42f11826ee3d6fdacb41b1c233`; no mining flags, adapter, Yiimp or Stratum were observed. Other sync-only coin daemons were present.
- Original pool: hostname `ip-172-31-83-232`, public IPv4 `100.51.160.163`. ZCU uses `zcu-mainnet-geth.service`, `/opt/zcu-mainnet/bin/geth`, and `/opt/zcu-mainnet/geth-datadir/geth.ipc`.
- Original pool's approved release SHA-256: `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`, version `v1.10.26-zcu-review2`, source commit `a73df0087d8175b743e42a71a3b95533cea1f7fc`.
- The auditor confirmed continued pool production during the three AWS bootnode restarts at 05:17 UTC. This is historical evidence, not today's health check.
- Bobby owns the Yiimp database, wallet and Stratum migration. Current migration readiness is awaiting his answer. Never put wallet keys, passwords or database exports in this packet.

## Required target state

1. Use the checksum-verified approved release above, not the replacement host's source-built fingerprint. Preserve the current executable, launcher, service and permissions before an atomic ZCU-only change.
2. Keep discovery disabled (`--nodiscover`). Use the exact four published static peers from `public/zcu/static-nodes.json`: node1 `34.203.169.66`, node2 `34.204.141.211`, node3 `52.54.211.140`, node-zcu `165.232.175.40`. Node-zcu remains static-only, never a discovery bootnode.
3. Restrict inbound TCP/UDP 31347 to those four IPv4 addresses. Preserve working operator access. Do not modify the public-node peer rules or add IPv6 rules.
4. Keep HTTP/WebSocket on loopback with only the previously approved API list `eth,net,web3,txpool,scrypt`; no remote admin/debug/personal/miner exposure. Management remains on local IPC. Check the migrated adapter's actual requests before approving the trim for that installation.
5. Keep current economics and payout unchanged. The proposed new wallet, 30-second cadence and reward are a separate review, not part of this move.
6. Before cutover, replacement ZCU is non-producing, with no active work-serving path to miners. Old and new pools must never produce simultaneously. A block's payout address alone cannot identify which host produced it.
7. After cutover the old pool stays non-mining rollback. Do not delete its binaries, chain data, wallet or database, or shut down unrelated coin services.

## Separate approval steps

### A — Fresh, short read-only preflight

Collect only what can have changed: both ZCU executable hashes, service/launcher and live arguments, sync/head/peer IDs, API bindings, replacement security-group rules, and Yiimp/adapter/Stratum readiness. Compare one identical block height and hash with both public endpoints. Confirm which services and ports serve other coins before touching shared components.

**Deliverable:** sanitized output, exact target paths/service names, proposed small diffs and the rollback commands for review. Unknown paths or service names are blockers; do not guess them. No broad reinventory of the completed public-node rollout.

### B — Prepare replacement, still non-producing

After separate approval: back up root-only configuration and current executable, stage and verify the approved release, narrow peer access without losing operator access, install the reviewed static peers and API settings. Apply only the reviewed replacement ZCU changes. Verify the running hash, unchanged chain config, sync and public matching block. No `geth init`, certificate reintroduction, live-wallet transfer or shared Stratum restart under this step.

**Gate:** replacement syncs correctly and cannot serve mining work; original pool continues producing. STOP on an unexpected binary, argument, config or service difference. Any rollback affects replacement ZCU only.

### C — Review migrated mining pipeline

Bobby supplies migration readiness. Inspect the actual adapter, Yiimp coin settings, endpoints and Stratum service topology. Pin the adapter fingerprint; confirm method use, work expiry/retry behavior, payout settings and intended cutover controls. The existing adapter was observed to self-disarm after repeated failures; explicitly verify its re-arm behavior rather than assuming restart recovery.

**Gate:** exact stop/start controls and a non-overlapping rollback are written and approved. Agree on the required consecutive externally confirmed block count and observation window before switching; neither is invented in this outline. If shared Stratum changes affect TXC/ISK or other coins, disclose that impact and obtain separate approval before proceeding.

### D — Attended, non-overlapping cutover

With both approvals and Bobby present: disable the old ZCU production/work-serving path first and verify it is inactive; then enable the reviewed new path. Record stop/start UTC times, service states, adapter/Stratum work and accepted-block evidence. Verify the required run of consecutive new-pool blocks against both public endpoints at identical heights and hashes.

**Gate:** block provenance comes from the new pipeline's submission/acceptance evidence, not merely the common reward wallet. Keep other coins untouched unless their explicitly reviewed migration is part of Bobby's approved window.

### E — Acceptance or rollback

On success, leave the old pool non-mining and retained for rollback; record hashes, configuration diff, peer identities and the accepted block sequence. No old-host deletion is included.

On failure, first disable and verify the new production/work-serving path is inactive. Only then restore the reviewed old path. Do not reactivate both to troubleshoot. Chain disagreement is a HOLD requiring investigation, not permission to mine on either divergent tip. Exact timeouts and recovery actions belong in the execution runbook and require sign-off.

## Today's independent queue

- Economics inputs: amended genesis draft with four intended fields and placeholder height `999999999`, Yiimp changes, and a confirmed Ubuntu 24.04 test host. Preserve the existing genesis identity; no live reinitialization. Height selection waits for the pool move and testing.
- SSH prefix-list swap: authorize the verified regional Instance Connect prefix-list rule, prove a fresh browser login, then revoke the old CIDR rule; separate approval, no daemon restart.
- Mempool developer confirmation that PopAnchor and ZCUAirHockey display as verified on `mempool.zerochill.com`; full node3 retirement remains blocked until confirmation and a separate role/dependency check.
- Confirm deletion of the outside-sync throwaway instance; no deletion inferred from missing DNS.

## Evidence and limits

Starting evidence: `zcu-five-host-dns-explorer-read-2026-12-10.md`, `zcu-pool-phase2-runbook-2026-12-10.md`, `zcu-pool-adapter-check-2026-12-09.md`, and `zcu-bootnodes-rollout-2026-12-10.md` in this directory. Published peer identities remain canonical in `public/zcu/static-nodes.json`.

This is the requested outline, not an executable runbook or fresh security certification. Today's migration readiness, replacement paths, security-group ID, adapter recovery, shared Stratum impact, acceptance block count and test-host identity are not yet verified. No production server was contacted or changed while preparing it.