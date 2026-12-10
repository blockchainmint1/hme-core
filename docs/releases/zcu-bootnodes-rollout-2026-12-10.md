# ZCU AWS bootnodes rollout — one bundled approval, 2026-12-10

Bobby requested completion at 04:29 UTC and explicitly requested **one approval covering all three
hosts** at 04:30 UTC. At 04:31 he asked not to repeat the recent long inventory process. The separate
read-only inventory round is withdrawn; the replacement script performs its own fresh checks and is
the only command to run on each host.

## Auditor review at 04:36 UTC

The auditor rejected the original script but accepted the bundled form and promised YES for the whole
sequence once exactly two defects were fixed. Both findings were valid: `admin.peers` reports hashed
node IDs rather than enode public-key prefixes, and a single immediate public lookup could confuse
normal propagation delay with a hash failure. The script now uses the auditor-supplied live node IDs
and retries each public hash lookup six times at ten-second intervals. No other script behavior was
changed. Five regression tests pass, including explicit checks for both audit findings.

Corrected script SHA-256:
`00316a5d4ef00cc395ddc874bc160e7330f9daf25466bbb1bb8b5e32911025b7`

The auditor's final YES is still pending on this corrected file; no host has run it.

## Final bundled approval at 04:40 UTC

**YES — node2 → node1 → node3 on exact script SHA-256
`00316a5d4ef00cc395ddc874bc160e7330f9daf25466bbb1bb8b5e32911025b7`.** The auditor verified the
package and that the diff contains only the two required changes. Run as root on node2 first with no
edits and paste complete output. On DONE, proceed to node1 and then node3, pasting each output before
the next. The auditor will confirm externally and may stop between hosts. Any STOP, ROLLBACK or HOLD
ends the sequence with later hosts untouched; HOLD leaves the change in place and is not undone.

## node2 STOP and one-line launcher correction at 04:43 UTC

node2 stopped before editing or restarting because it already had a bootnodes setting. The supplied
read-only line showed a **single-line launcher** with two old private-AWS bootnodes (node1 at
10.7.3.195 and node3 at 10.7.36.88). node1/node3 remained untouched. The 04:40 approval applies only
to the prior file and was not used to restart anything.

The revised script replaces exactly one existing bootnodes value (including this single-line shape)
or adds one when absent. Its live-argument gate now permits either addition or replacement while still
requiring every other argument to remain identical. New tests exercise the reported single-line
launcher, replacement versus addition, and rejection of any extra argument change. The revised file
needs auditor confirmation on its new hash before node2 is retried.

Revised script SHA-256:
`d42577f8e6b54b7d09126bfc0eec81df418203281b3f48a1263881413261dea8`

Same-rule sweep: the public fresh-node installer, outside-sync installer, Node setup generator and
configuration guide were read and already use the three public AWS bootnodes with node-zcu static-only;
the 12 Node setup security tests pass. Historical Phase 2 documents retain the old private addresses as
settled evidence and are deliberately unchanged. Live node1/node3 wrappers have not been read; the
same fail-closed script will handle either addition or replacement and stop on an unknown shape.

## Auditor correction and v3 approval at 04:46 UTC

The auditor withdrew the earlier Ethereum-DHT concern: node2's existing private-VPC bootnodes already
prevented use of the default Ethereum list, and private discovery seeds can advertise public addresses
correctly. node1/node3 are probably similar but remain unverified. This rollout is therefore an optional
launcher tidy-up, not a network fix. The auditor recommends folding it into the later economics
reinitialization round, but **approves v3 now** on SHA-256
`d42577f8e6b54b7d09126bfc0eec81df418203281b3f48a1263881413261dea8` if Bobby chooses to proceed.
No further auditor round-trip is needed either way. Bobby chose **Proceed tonight** at 04:47 UTC;
the exact approved v3 file is therefore authorized for node2 first, then node1/node3 under the same
output-before-next and stop-on-failure terms. No host has been restarted yet. A read-only node1/node3
bootnodes check was supplied independently but is not a gate for the approved script.

Read-only confirmation at 04:48 UTC: node1 already pins private node2 (10.7.16.154) and node3
(10.7.36.88); node3 already pins private node1 (10.7.3.195) and node2 (10.7.16.154). Together with
node2's observed wrapper, this closes the default-Ethereum-DHT concern for all three AWS hosts. The
approved public-address replacement remains a tidy-up and does not change the running sequence.

## Completed sequence — operator output received

Bobby supplied successful output in the approved order using v3. Each host reported five peers,
a new block matching the public same-height check and `BOOTNODES DONE`; no HOLD or ROLLBACK was
reported in these successful runs.

| Host | Run start (UTC, Dec 10) | Verified block | Matching public endpoints | Retained backup |
| --- | --- | --- | --- | --- |
| node2 | 04:48:42 | 73678 | node-zcu.honest.money, rpc.zerochill.com | `/mnt/data/zcu-mainnet/bootnodes-backup-20261210T044842Z` |
| node1 | 05:01:38 | 73680 | node-zcu.honest.money | `/mnt/data/zcu-mainnet/bootnodes-backup-20261210T050138Z` |
| node3 | 05:05:03 | 73682 | node-zcu.honest.money, rpc.zerochill.com | `/mnt/data/zcu-mainnet/bootnodes-backup-20261210T050503Z` |

Verified hashes from the supplied output:
- node2: `0xa6c02be00a7a9221869617b178a610ea1db6b47cb1544fb3286dd96466a25bfd`
- node1: `0x8dbc3899a7b7296838a46c3fda8d32d3902d202043643cb034b032b2e6ad9b28`
- node3: `0xbae0dc153f09b367e1e6f9660e9d72bce1ddc16bfc5bf3ea67b76aa6453589cb`

At 05:17 UTC the auditor confirmed from outside that both public endpoints retain all three exact
hashes, both show tip 73682 and the release client string, and the pool produced throughout. The
auditor also confirmed all three launchers carry the three published bootnodes, node-zcu remains
static-only, and the pool and hme_pool_clean are unchanged.

Evidence gap: the available pasted results are completion excerpts, not the three complete raw run
outputs. Their launcher diffs have not been supplied and must not be reconstructed or represented
as raw evidence. Bobby has been asked to upload the complete saved outputs. The separate pre-run
grep excerpts recorded at 04:48 show private fleet bootnodes on node1 and node3, but do not replace
the requested run diffs or prove every earlier historical configuration.

The sequence is complete; no further restart is requested. node-zcu, pool, binary release, chain data, APIs,
firewalls and economics were outside this change. Earlier pending/no-restart statements above are
historical checkpoints superseded by this completion record.

## Original bundled request

Approve the same reviewed script `docs/releases/zcu-add-aws-bootnodes-2026-12-10.sh` in this exact order:

1. node2 (`ip-10-7-16-154`)
2. node1 (`ip-10-7-3-195`)
3. node3 (`ip-10-7-36-88`)

Bobby's owner approval covers that sequence. No restart occurs until one bundled auditor YES covers
all three. After each host, paste its output; a successful result moves to the next host without a new
owner-approval round. Any STOP, ROLLBACK or HOLD stops the sequence and later hosts stay untouched.

## What the script does

- Confirms the named host, one active geth, sync complete and the running release SHA-256
  `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`.
- Saves the wrapper, live arguments, chain config and head in a new root-only backup directory.
- If bootnodes are absent, inserts exactly one setting before the existing `--datadir` line. If one
  existing setting is present, including in the reported single-line launcher, replaces only its value.
  Zero or multiple matches in unexpected shapes are a STOP.
- Uses only the three AWS enodes from `public/zcu/static-nodes.json`. node-zcu is not a bootnode
  because its `discport=0`; it remains a static peer.
- Checks shell syntax, restarts only `zcu-mainnet-geth.service`, and requires service active within
  60 seconds, exactly one geth and the same running binary.
- Token-compares live arguments so the only permitted difference is the one bootnodes setting, and
  compares the chain config before/after.
- Requires the other three public-node identities and at least four total peers within 10 minutes;
  additional public peers are allowed.
- Requires a new block within 15 minutes and a same-height hash match on node-zcu plus, where
  applicable, rpc.zerochill.com. No new block or public disagreement is HOLD, not rollback.
- A service, binary, argument, config or peer failure restores the original wrapper and restarts once.
  No binary, chain data, firewall, API, economics, node-zcu, pool or other service is changed.

Normal path is roughly 3–5 minutes per host because blocks currently arrive every few minutes; the
script has hard 10-minute peer and 15-minute new-block limits rather than waiting indefinitely.

## Execution after the bundled auditor YES

Paste the script's contents on node2 using:

```bash
sudo bash
```

After node2 prints `node2 BOOTNODES DONE`, paste its output and run the same script on node1, then
node3. Do not run the script simultaneously on multiple hosts. There is no `geth init`, daemon reload,
manual editor session or separate preflight round.

## Raw outputs — owner decision, 13:14 UTC Dec 10

Bobby declined to upload the three full raw outputs. The evidence of record is the supplied DONE excerpts, the auditor's independent 05:17 UTC outside confirmation, and the 04:48 UTC read-only bootnodes lines showing node1 and node3 previously pinned only private fleet addresses (never the Ethereum default list). No further action.
