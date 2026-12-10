# ZCU open-network step — draft for auditor sign-off (2026-12-06)

Status: rev4 with approved build-recipe amendment — PREPARATION ONLY. The auditor signed the two-phase procedure and now reports independent byte-for-byte reproduction of the release binary. Bobby approved the recipe correction and preparation of node2's first step on 2026-12-06 at 21:42 UTC, explicitly with no restart yet. Rev3 remains withdrawn and MUST NOT be executed. This documentation revision changes no server, service, firewall, binary or chain data. No activation is scheduled.

## Scope
Move all five live ZCU geth processes onto one reviewed program (hme-zcu-geth main
`a73df0087d8175b743e42a71a3b95533cea1f7fc`) and open public peering. Wallet, reward
and 180-second timing stay exactly as today: `ZCUUpgradeBlock` stays unset, so the
legacy rules apply (CheckConfigForkOrder rejects upgrade parameters without a block).

## Why no genesis re-init is needed for this step
This migration uses the existing stored chain configuration; it does not require
rewriting genesis or changing the mining wallet. node2's stored config
(admin_nodeInfo, 2026-12-06) already contains:
`scrypt.requiredCoinbaseAddress = 0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe`,
`requiredCoinbaseActivationHeight = 1`, chainId 90031273. Pre-flight 1 confirms the
same on every node before its swap; any node that differs stops the step.

## Fleet (read-only inventory, 2026-12-06, ~block 72,040)
| Order | Node | Private / public | Current build | Current sha256 | Service / start |
|---|---|---|---|---|---|
| 1 | node2 | 10.7.16.154 / 34.204.141.211 | 0060dcca | 50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77 | zcu-mainnet-geth → start-mainnet-geth.sh |
| 2 | node-zcu.honest.money (DO) | 165.232.175.40 | a877cbb2 | 92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd | zcu-geth.service, runs as root |
| 3 | node1 / rpc.zerochill.com | 10.7.3.195 / 34.203.169.66 | 0060dcca | 50e5f657… | same |
| 4 | node3 / scan.zerochill.com | 10.7.36.88 / 52.54.211.140 | 0060dcca | 50e5f657… | same; BlockScout depends on it |
| 5 | pool ZCU node (only producer) | 172.31.83.232 / 100.51.160.163 | unlabeled export | 3b90e83aa2580ff7e6eef3c5ac245d345eb29e90fc4260feac06464d8e70e25c | /opt/zcu-mainnet, user zcu, --mine |

## Release binary (gate before the first Phase 1 restart)
The repository Dockerfile pins Go 1.18 (cannot build this tree) and produces a musl/Alpine
binary; every node runs glibc. It is not used. Recipe, run identically by us and the auditor:

```bash
set -euo pipefail
IMG=golang:1.21.13-bookworm@sha256:c6a5b9308b3f3095e8fde83c8bf4d68bd101fce606c1a0a1394522542509dda9
COMMIT=a73df0087d8175b743e42a71a3b95533cea1f7fc
rm -rf /tmp/zcu-release && mkdir -p /tmp/zcu-release/out
git clone https://github.com/blockchainmint1/hme-zcu-geth.git /tmp/zcu-release/src
git -C /tmp/zcu-release/src checkout -B release-a73df008 "$COMMIT"
test "$(git -C /tmp/zcu-release/src rev-parse HEAD)" = "$COMMIT"
docker run --rm -v /tmp/zcu-release/src:/src -v /tmp/zcu-release/out:/out -w /src \
  -e TZ=UTC -e GOFLAGS=-trimpath -e CGO_ENABLED=1 -e GOROOT=/usr/local/go "$IMG" \
  bash -c 'git config --global --add safe.directory /src && make geth && cp build/bin/geth /out/geth'
sha256sum /tmp/zcu-release/out/geth
docker run --rm -v /tmp/zcu-release/out:/out "$IMG" /out/geth version   # must show Git Commit a73df008…
```

Run twice on separate machines; both of ours and the auditor's must give one identical
sha256. That hash (written into this file as RELEASE_SHA256 before the first restart) is the only
binary installed. The auditor's host-build `e747c012…` is a reference only.

RELEASE_SHA256: **5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0**.

The auditor's uploaded `The_fingerprints_localize_it_well._Sizes_are_pasted.md`
reports independently unpacking and verifying the pinned image layers, building
inside that filesystem with the project's `make geth`, and reproducing this hash
and Go build ID byte-for-byte. Bobby's two test-host results previously reported
the same hash. This workspace reviewed that evidence; it did not rerun those builds.

The initial mismatch was the linked commit-date string, not a source-code change:
the build helper skips that date for detached HEAD. Use the named branch above
and UTC consistently; preserve the exact-commit check. The matching binary prints
`Git Commit Date: 20261129`. Earlier differing fingerprints are not release targets.
The existing matching binaries do not need rebuilding. Build verification is
cleared by the auditor's report, not permission to restart live hosts.

## Do NOT run `geth init`
Auditor proved (2026-12-06): new binary started on a datadir written by today's binary,
with no init and no settings change, reported the legacy coinbase, no schedule, and
imported 3,560 live blocks to 72,046 (0xccfa48…). Swap binary, edit flags, restart. The
amended genesis belongs only to the later economics fork.

## Two-phase procedure — do not combine the restarts
The auditor's correction reports that today's binary with `--zcu.rootkey` verifies
certificates on every incoming and outgoing connection. A direct binary swap creates
two incompatible peer groups; the strict pool cannot send blocks to upgraded nodes.
The auditor reproduced that failure and reports a three-node correction test: all
three nodes retained both other peers after each of six restarts. This is auditor
evidence, not a new test run by this workspace, and not a five-host live rehearsal.

Both phases use **node2 → node-zcu → node1 → node3 → pool**. Finish and verify Phase 1
on all five before any Phase 2 swap. Schedule one attended maintenance session;
the pool operator must be present for both pool restarts. Production pauses during
each pool restart, and scan may pause during each node3 restart. Stratum, other coins,
wallets, chain data, service users and mining settings remain untouched.

### Phase 1 — today's binary; remove checking, retain presentation
For each host, back up its actual start script/unit, remove **only**
`--zcu.rootkey <path>`, retain `--zcu.authkey <path>` and its certificate file, and
restart only that host's ZCU process. Do not swap the binary, change NAT, discovery,
API lists, bootnodes or firewall rules as part of this phase. Reload systemd only
where its unit was edited. Inspect the resulting process arguments to confirm the
rootkey option is absent and authkey is still present.

After each restart, apply the verification checks below using the **old** recorded
binary fingerprint. Stop on failure; do not treat missing peers as expected. Before
Phase 2, confirm all five have rootkey absent, authkey retained, their original
binaries, restored baseline peer identities, and continued block propagation.

### Phase 2 — reviewed release; remove presentation and apply host edits
Back up each host's verified Phase 1 script/unit separately. Swap to the identical
checksum-verified release binary, remove `--zcu.authkey <path>` (rootkey must remain
absent), apply only the per-host edits below, and restart that host's ZCU process.
Leave both certificate/key files on disk for rollback. Reload systemd only where
its unit was edited. Verify the new process has neither certificate option.
Everything not listed stays byte-for-byte as shown in the inventory.

## Exact per-host Phase 2 flag edits

| Host | Where the flags live | `--nat` | `--nodiscover` | Other |
|---|---|---|---|---|
| node-zcu (DO) | `zcu-geth.service` ExecStart (confirm with `systemctl cat zcu-geth`) | `extip:165.232.175.40` (unchanged) | keep | remove the duplicate second `--http.vhosts …` and `--http.corsdomain *` pair |
| node2 10.7.16.154 | `/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh` | `extip:10.7.16.154` → `extip:34.204.141.211` | remove | `--http.api`/`--ws.api` `eth,net,web3,debug,txpool,admin,scrypt` → `eth,net,web3,txpool,scrypt` |
| node1 10.7.3.195 | same script | `extip:10.7.3.195` → `extip:34.203.169.66` | remove | APIs already trimmed; none |
| node3 10.7.36.88 | same script | `extip:10.7.36.88` → `extip:52.54.211.140` | remove | keep BlockScout's `debug` tracing; drop only `admin`: HTTP/WS API list becomes `eth,net,web3,debug,txpool,scrypt` |
| pool 172.31.83.232 | locate with `systemctl cat` / `ps -o ppid` before edit | `extip:172.31.83.232` → `extip:100.51.160.163` | keep | same API trim as node2; keep `--mine --miner.threads 1 --miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe` |

Bootnodes are kept exactly as today. AWS nodes reference each other by private IP, which
stays correct inside the VPC. RPC ports stay bound to 127.0.0.1. Node3's local debug
tracing must not become publicly reachable through its reverse proxy.

## Firewall gate — before Phase 1, public opening only after Phase 2
Inspect and record attached AWS security groups, DigitalOcean firewall rules and
host firewalls first; historical port observations are not proof of today's rules.
During both phases, preserve existing restrictions and do not broaden P2P access.
Today's binary retains two audited P2P denial-of-service bugs, so removing rootkey
must not expose it to additional untrusted peers before its binary swap.

If any host already allows world access on 31347, pause for an explicitly approved
temporary restriction plan before Phase 1. Derive rules from the five verified peer
addresses and actual private/public paths in the inventory; preserve AWS internal
peering, the pool, DO and operator access. Do not blindly use public addresses where
private traffic is used, or change shared rules affecting other coin services.
No firewall change is authorized by this document-preparation approval.

Only after all five pass Phase 2 may the separately approved public-peering rules
open 31347 TCP+UDP to IPv4 `0.0.0.0/0` on node1, node2 and node3 for the outside
acceptance test. Keep RPC/service ports restricted; IPv6 remains deferred.

## Pre-flight on each node (look-only)
1. Stored chain config shows the wallet above and no zcuUpgrade fields.
2. Head within 2 blocks of the other nodes.
3. Separate original binary and start script/unit backups exist; capture hashes,
   version output, actual service/launch mechanism and complete process arguments.
4. Record baseline peer identities, not just counts, through local IPC; the pool
   must see node1, node2 and node3 before starting. Resolve any discrepancy first.
5. Record the firewall review, verified public/static peer endpoints, release hash,
   independent reproduction results and auditor signature for this exact rev4.
6. Pool operator is present and both ZCU-only restart pauses are agreed. Locate the
   pool's actual service/parent process before edits; do not guess a launcher.

## Verify after every restart (within 5 minutes), before the next
- ZCU process/service active with the phase-specific arguments and fingerprint:
  original version/hash in Phase 1; commit a73df008 and RELEASE_SHA256 in Phase 2.
- Every baseline peer identity reconnects, not merely an equal number of strangers.
  Check locally through IPC, e.g. `geth attach <datadir>/geth.ipc --exec 'admin.peers'`,
  using the inventoried executable/user/socket; never enable public admin to check.
- The pool sees all three AWS nodes between restarts. A restarting process naturally
  disconnects briefly; the pool itself also pauses twice. Restore the full baseline
  after each restart before proceeding; persistent loss is not an acceptable mixed state.
- Heads agree at a common height/hash and newly produced blocks propagate. At today's
  180-second target, five minutes without a block alone is not proof of failure;
  if no new block arrives, hold the next step pending block-propagation evidence.
- No error/fatal in the journal since restart.
- node3: scan.zerochill.com shows new blocks and tracing still works. After each pool
  restart: a new ZCU block is mined, accepted and observed on the other nodes.
- Stored wallet/config remains unchanged, with no upgrade scheduled. Record each
  new binary hash/version after Phase 2 as the baseline for a later economics fork.

## Rollback — phase-specific, no chain-data edits
Stop progression at the first failed check; the pool operator coordinates recovery.
In Phase 1, restore that host's original start script/unit and original binary if
needed, then restart ZCU and verify baseline peers before proceeding. Phase 1 peers
still present certificates, so this rollback retains the original strict behavior.

In Phase 2, restore the **Phase 1** script/unit and original binary: rootkey remains
absent and authkey is retained. Do not restore the original strict rootkey settings
while any peer is certificate-free, or the network split returns. Reload systemd
where required; verify peers and propagation. A full return to strict mode would
require a separately coordinated all-host recovery, not an isolated rollback.
No `geth init`, data deletion, wallet change, forced kill, stratum restart or other
coin restart is part of rollback. Exact host commands remain a later execution task.

## Acceptance test (after all five)
A fresh outside node with no certificate files syncs to the tip and stays in sync
through at least one newly produced block. Verify public/static peer information
first: the reviewed binary has no built-in ZCU bootnodes. Recheck that public RPC
does not expose admin/debug and confirm scan and pool health. Record evidence;
do not claim the live network is open until this test passes.

## Out of scope
New wallet, 35.33333333 reward, 30-second spacing, LWMA, confirmation policy, and the
replacement pool. Those need a scheduled activation and genesis amendment later.

## Rev4 auditor handoff and signature gates (2026-12-06)
Source evidence: uploaded `Good_catch_by_whoever_wrote_that_clarification_pasted.txt`.
The auditor withdrew amendment 2 and the single-restart procedure, confirmed strict
peers reject converted peers whichever side dials, and requested this two-phase
replacement for signature. Earlier rev3 approval wording is superseded, not authority
to execute. The uploaded note says "Fold this into rev4 and I will sign that";
it was not a signature on this document. Subsequent uploaded sign-off approved
rev4; the latest independent-build report explicitly says the matching release
hash satisfies rev4's gate and leaves current preflights and attended maintenance
approval as the remaining conditions for the first Phase 1 restart.

Retained prior auditor findings: the pinned image digest resolves to the Go 1.21.13
bookworm index; the reported copied-datadir import preserved legacy rules through
3,560 blocks; node3 needs debug tracing; node-zcu's checked public RPC exposed no
admin/debug. These are reported prior checks, not freshly rerun live observations.

Auditor procedure sign-off and independently reproduced RELEASE_SHA256 are now
recorded. Before execution, refresh per-host preflight/firewall evidence and obtain
separate owner/operator approval for attended live maintenance. Bobby is the pool
operator; preparation approval is not restart approval. Temporary AWS/DO restrictions
were separately approved and reported applied earlier in this conversation; this
revision changes none of them and authorizes no public opening. No binary was built
or installed, no GitHub source was changed, and no runtime or rehearsal test was run
as part of this revision.

Node2's review-only first-step checklist and read-only refresh command are in
`zcu-node2-phase1-preparation-2026-12-06.md`.

The auditor's 21:51 UTC review accepts the preparation and read-only refresh,
not the restart. Submit fresh node2 output together with actual current 31347
rules for node1, node2, node3, the pool and DigitalOcean. Earlier descriptions
of applied restrictions do not satisfy this gate. If world access exists on any
host, Phase 1 waits. Collection instructions are in
`zcu-current-preflight-evidence-2026-12-06.md`; no live output has been collected
by this workspace, which has no connected server/AWS/DigitalOcean access.
