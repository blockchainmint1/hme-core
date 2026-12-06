# ZCU open-network step — draft for auditor sign-off (2026-12-06)

Status: rev3 — auditor SIGNED rev2 with two amendments (folded in below). Approved to execute; not yet executed. Nothing has been changed on any server. No activation is scheduled.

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
The repository Dockerfile pins Go 1.18 (cannot build this tree) and produces a musl/Alpine
binary; every node runs glibc. It is not used. Recipe, run identically by us and the auditor:

```bash
set -euo pipefail
IMG=golang:1.21.13-bookworm@sha256:c6a5b9308b3f3095e8fde83c8bf4d68bd101fce606c1a0a1394522542509dda9
COMMIT=a73df0087d8175b743e42a71a3b95533cea1f7fc
rm -rf /tmp/zcu-release && mkdir -p /tmp/zcu-release/out
git clone https://github.com/blockchainmint1/hme-zcu-geth.git /tmp/zcu-release/src
git -C /tmp/zcu-release/src checkout --detach "$COMMIT"
test "$(git -C /tmp/zcu-release/src rev-parse HEAD)" = "$COMMIT"
docker run --rm -v /tmp/zcu-release/src:/src -v /tmp/zcu-release/out:/out -w /src \
  -e GOFLAGS=-trimpath -e CGO_ENABLED=1 "$IMG" \
  bash -c 'git config --global --add safe.directory /src && make geth && cp build/bin/geth /out/geth'
sha256sum /tmp/zcu-release/out/geth
docker run --rm -v /tmp/zcu-release/out:/out "$IMG" /out/geth version   # must show Git Commit a73df008…
```

Run twice on separate machines; both of ours and the auditor's must give one identical
sha256. That hash (written into this file as RELEASE_SHA256 before node 1) is the only
binary installed. The auditor's host-build `e747c012…` is a reference only.

## Do NOT run `geth init`
Auditor proved (2026-12-06): new binary started on a datadir written by today's binary,
with no init and no settings change, reported the legacy coinbase, no schedule, and
imported 3,560 live blocks to 72,046 (0xccfa48…). Swap binary, edit flags, restart. The
amended genesis belongs only to the later economics fork.

## Exact per-host flag edits
Common to all five: delete `--zcu.rootkey <path>` and `--zcu.authkey <path>` (leave the
files on disk). Everything not listed stays byte-for-byte as shown in the inventory.

| Host | Where the flags live | `--nat` | `--nodiscover` | Other |
|---|---|---|---|---|
| node-zcu (DO) | `zcu-geth.service` ExecStart (confirm with `systemctl cat zcu-geth`) | `extip:165.232.175.40` (unchanged) | keep | remove the duplicate second `--http.vhosts …` and `--http.corsdomain *` pair |
| node2 10.7.16.154 | `/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh` | `extip:10.7.16.154` → `extip:34.204.141.211` | remove | `--http.api`/`--ws.api` `eth,net,web3,debug,txpool,admin,scrypt` → `eth,net,web3,txpool,scrypt` |
| node1 10.7.3.195 | same script | `extip:10.7.3.195` → `extip:34.203.169.66` | remove | APIs already trimmed; none |
| node3 10.7.36.88 | same script | `extip:10.7.36.88` → `extip:52.54.211.140` | remove | same API trim as node2, only after confirming BlockScout does not call `debug_*` (if it does, keep `debug`, drop `admin` only) |
| pool 172.31.83.232 | locate with `systemctl cat` / `ps -o ppid` before edit | `extip:172.31.83.232` → `extip:100.51.160.163` | keep | same API trim as node2; keep `--mine --miner.threads 1 --miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe` |

Bootnodes are kept exactly as today. AWS nodes reference each other by private IP, which
stays correct inside the VPC. Firewall: P2P 31347 TCP+UDP must be open to 0.0.0.0/0 on
node1, node2 and node3 before the outside acceptance test. RPC ports stay bound to 127.0.0.1.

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

## Rev3 amendments (auditor sign-off, 2026-12-06)
1. **Order is node2, node-zcu, node1, node3, pool** (replaces the order column above).
   node-zcu's only peer is node2, so converting node-zcu first would isolate it.
2. **"Peer count back to previous value" is withdrawn.** Converted nodes are refused by
   still-strict nodes by design. Instead, at every step the one check that must never
   fail: **the pool sees all three AWS nodes** (the block path). Expected peers per step
   come from the auditor's table in the ZCU Upgrade 68920 Review. Steps 1–4 run back to
   back in one session so the mixed state lasts minutes.
   Open clarification for the auditor before step 1: confirm the pool (still on rootkey
   until step 5) keeps converted node2/node1/node3 as peers, i.e. the certificate check
   does not reject them on the pool's side. If it would, the invariant cannot hold.
3. Notes: after trimming `admin`, check peers via the IPC socket
   (`geth attach <datadir>/geth.ipc --exec admin.peers.length`). BlockScout uses debug
   tracing, so **node3 keeps `debug`** and drops only `admin`. Record each node's new
   sha256 and `geth version` after its swap; that is the baseline for the economics fork.
4. Verified by auditor: image digest resolves to the current 1.21.13-bookworm index;
   node-zcu public RPC exposes no admin/debug; the binary has no built-in ZCU bootnodes,
   so the published static-nodes file and three hostnames must be accurate before ports open.
