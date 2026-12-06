# ZCU open-network step — draft for auditor sign-off (2026-12-06)

Status: DRAFT. Nothing has been changed on any server. No activation is scheduled.

## Scope
Move all five live ZCU geth processes onto one reviewed program (hme-zcu-geth main
`a73df0087d8175b743e42a71a3b95533cea1f7fc`) and open public peering. Wallet, reward
and 180-second timing stay exactly as today: `ZCUUpgradeBlock` stays unset, so the
legacy rules apply (CheckConfigForkOrder rejects upgrade parameters without a block).

## Why no genesis re-init is needed for this step
The review code removed the built-in mining wallet and reads it from stored chain
config. node2's stored config (admin_nodeInfo, 2026-12-06) already contains:
`scrypt.requiredCoinbaseAddress = 0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe`,
`requiredCoinbaseActivationHeight = 1`, chainId 90031273. Pre-flight 1 confirms the
same on every node before its swap; any node that differs stops the step.

## Fleet (read-only inventory, 2026-12-06, ~block 72,040)
| Order | Node | Private / public | Current build | Current sha256 | Service / start |
|---|---|---|---|---|---|
| 1 | node-zcu.honest.money (DO) | 165.232.175.40 | a877cbb2 | 92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd | zcu-geth.service, runs as root |
| 2 | node2 | 10.7.16.154 / 34.204.141.211 | 0060dcca | 50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77 | zcu-mainnet-geth → start-mainnet-geth.sh |
| 3 | node1 / rpc.zerochill.com | 10.7.3.195 / 34.203.169.66 | 0060dcca | 50e5f657… | same |
| 4 | node3 / scan.zerochill.com | 10.7.36.88 / 52.54.211.140 | 0060dcca | 50e5f657… | same; BlockScout depends on it |
| 5 | pool ZCU node (only producer) | 172.31.83.232 / 100.51.160.163 | unlabeled export | 3b90e83aa2580ff7e6eef3c5ac245d345eb29e90fc4260feac06464d8e70e25c | /opt/zcu-mainnet, user zcu, --mine |

## Release binary (gate before node 1)
Build a73df008 twice inside a pinned `golang:1.21.13` container (repository Dockerfile
still pins Go 1.18 and must be updated first). Both builds and the auditor's
container build must give one identical sha256; that hash is the only one installed.
The auditor's host-build reference `e747c012…` is machine-specific and not used.

## Per-node edits (same restart)
- Swap binary only; keep a `geth.bak-0060dcca` (or `.bak-a877cbb2` / `.bak-pool`) copy.
- Remove `--zcu.rootkey …` and `--zcu.authkey …`. Do not delete key files.
- `--nat extip:<public IP from table>`.
- Remove `--nodiscover` on node1, node2, node3. Keep it on node-zcu and pool for now.
- Keep all `--bootnodes`/static peers, datadir, ports, API lists bound to 127.0.0.1.
- Pool only: keep `--mine --miner.threads 1 --miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe`.
- node-zcu only: move to a dedicated `zcu` user with NoNewPrivileges/PrivateTmp, matching AWS units.
- AWS hosts: edit /mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh (backup `.bak-2026-12-06`).

## Pre-flight on each node (look-only)
1. Stored chain config shows the wallet above and no zcuUpgrade fields.
2. Head within 2 blocks of the other nodes.
3. Backup of binary and start script/unit exists.

## Verify after each node (within 5 minutes), before the next
- Service active; version reports commit a73df008 and the release sha256.
- Peer count back to at least its previous value; head advancing and equal to peers.
- No error/fatal in the journal since restart.
- node3: scan.zerochill.com shows new blocks. Pool: new block mined and accepted.

## Rollback (per node, one command each)
Restore the backup binary and script/unit, restart. No chain data is touched.

## Acceptance test (after all five)
A fresh outside node with no certificate files syncs to the tip and stays in sync.

## Out of scope
New wallet, 35.33333333 reward, 30-second spacing, LWMA, confirmation policy, and the
replacement pool. Those need a scheduled activation and genesis amendment later.
