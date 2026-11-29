# ZCU combined mainnet upgrade — block 68,920

Status: **WITHDRAWN ACTIVATION / AUDIT HOLD — historical candidate only, do not deploy**. On Nov 29, Bobby paused all ZCU upgrades pending review of the full ZCU Geth audit and agreement on remediation. Block 68,920 and the Nov 30 02:13 UTC estimate are withdrawn. The old build entry point now exits before downloads or system changes. The byte-identical patch below is retained as historical evidence, not an approved schedule. No live node or pool was upgraded by this work.

See `docs/releases/zcu-audit-review-2026-11-29.md` for findings, compatibility implications and approval gates. A fresh activation height and replacement reviewed candidate are required before any release.

## Requested rules

The archived candidate encoded all changes together on ZCU mainnet chain ID 90031273 at block **68,920**. This schedule is withdrawn; the following table describes that historical artifact only.

| Rule                   | Through block 68,919                         | From block 68,920                                   |
| ---------------------- | -------------------------------------------- | --------------------------------------------------- |
| Required mining wallet | `0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe` | `0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82`        |
| Target block spacing   | 180 seconds                                  | 30 seconds                                          |
| Static block reward    | 212 ZCU                                      | 35.33333333 ZCU                                     |
| Difficulty adjustment  | Legacy 40-block / 7,200-second interval      | LWMA-1 every block, up to 60 post-activation blocks |
| Program version        | `1.10.26-stable`                             | `1.10.26-zcu-68920`                                 |

Bobby confirmed control of the new wallet's keys on 2026-11-21. No private key was requested or stored.

The fractional reward is rounded **down** to eight decimal places. Expected issuance changes from exactly 101,760 ZCU/day to 101,759.9999904 ZCU/day at target cadence: a reduction of 0.0000096 ZCU/day, rather than accidentally increasing issuance through rounding.

## Difficulty transition

Changing the target constant alone would not make the current network produce 30-second blocks. At activation, the candidate therefore divides the parent's difficulty by six, approximating the new cadence at unchanged hashrate. A parent difficulty below six retains difficulty one.

Later blocks use LWMA-1 with a 60-block maximum window. Partial post-activation windows are used until 60 new blocks exist. Historical 180-second intervals are deliberately excluded, and each solve time is capped at six times the 30-second target. Mining work responses report the height-aware 30-second target and one-block retarget interval.

This LWMA-1 variant has no separate aggregate minimum-weighted-time clamp. A one-second first post-activation sample can therefore raise difficulty approximately 30-fold. That startup response is covered by an exact regression vector and requires explicit auditor approval; it is not presented as a mainnet-proven outcome.

The RPC's advisory coinbase maturity remains **20 blocks**, so a pool following that policy would reduce its expected waiting time from about 60 minutes to about 10 minutes. The full audit identifies this as pool metadata, not an enforced on-chain spending lock. Application confirmation counts and other block-count waits are not rewritten by this patch; their operators must review the sixfold change in wall-clock meaning.

## Source reconciliation

Checked on 2026-11-29 at about 01:43 UTC:

- `node-zcu.honest.money`: `Geth/v1.10.26-stable-a877cbb2`, block 68,450.
- `rpc.zerochill.com`: `Geth/v1.10.26-stable-0060dcca`, block 68,450.
- Canonical source: `https://github.com/blockchainmint1/zcu-geth`, `main` at `a877cbb27062ff7f42f8336075a911d1dc18ed4b`.
- That canonical commit says: `Replace with corrected ZCU last good 0060dcca source`.
- `MainNext` at `5c4af2e1f6f81fe0bc03dbe63e740731bc5f37c9` adds only six bootstrap/documentation artifacts; it does not change consensus source.

The 40-interval live sample from blocks 68,410 to 68,450 covered 7,503 seconds: **187.575 seconds average**. Extrapolating 470 blocks from 68,450 gives block 68,920 at roughly 2026-11-30 02:13 UTC. This is an estimate, not a guaranteed activation time.

## Canonical artifacts

- Patch: `public/patches/zcu-mainnet-68920.patch`
- Patch SHA-256: `6186a5dc903b689a8648e21003a07d76544b314ceb85fc2a264ceaebb33157e2`
- Isolated build script: `public/install/zcu-build-68920.sh`
- Static delivery tests: `public/patches/tests/test_zcu_mainnet_upgrade.py`
- Base source archive SHA-256: `e1256e2efae09fd3139290ecab3182109e83ab3281031d8d2bb0d6c4fb44debb`
- Go 1.21.13 Linux amd64 archive SHA-256: `502fc16d5910562461e6a6631fb6377de2322aad7304bf2bcd23500ba9dab4a7`

The patch adds activation-specific consensus and test files, routes both mining-work interfaces through height-aware timing, makes the reward height-aware, and adds the activation-specific version label. It does **not** require a genesis rewrite, chain reset, balance recount, wallet-file copy, or configuration-secret change.

## Verification completed in this workspace

Using the pinned Go 1.21.13 tool and canonical `a877cbb` source:

- `go test ./consensus/scrypt` — passed.
- `go test ./miner ./eth` — passed.
- `go test ./core ./params` — passed.
- `make geth` — passed.
- `build/bin/geth version` — `1.10.26-zcu-68920`, commit `a877cbb27062ff7f42f8336075a911d1dc18ed4b`.
- Patch reverse dry-run and whitespace checks — passed.
- Final `zcu-build-68920.sh` run from clean downloads through all expanded tests and packaging — passed; isolated candidate SHA-256 `59d474cd66ebd4c9c1da9fab71187c81147df231309a8470e17e4dba85ba7076` (candidate only, not a release checksum).
- Six static delivery tests and shell syntax validation — passed.
- Browser verification of the ZCU page, Chains hub card, patch download and build-script download — passed with no console errors.
- New regression coverage proves the exact wallet boundary, old-wallet rejection, exact rewards and daily issuance, 180-to-30-second boundary, 40-to-1 retarget boundary, activation difficulty division and rounding, legacy-history exclusion, an independently calculated mixed three-sample vector, one-second and 180-second-cap responses, pow-limit clamping, the first full window at 68,980 and first eviction at 68,981, actual finalized state balances, and batched verification across activation.
- Forty-eight existing project patch tests also passed before the expanded ZCU vectors were added.

An independent read-only code review found that mining fee recipients could depend on legacy genesis configuration even though consensus forced the new wallet. The patch now places the activation rule in `params.ChainConfig.RequiredCoinbase`, shared by mining and consensus, and tests activation with legacy wallet settings absent. The reviewer found no LWMA arithmetic error; stronger vectors above address its coverage concerns.

These are candidate tests, not evidence of a live mainnet upgrade or third-party security approval.

## Required rollout gates

1. Run the isolated build script on a non-production build box and retain its output hash and test log.
2. Submit the exact patch to the canonical source through a protected review branch and pull request. Do not bypass repository protections.
3. Obtain third-party audit of the activation arithmetic, LWMA transition, historical-rule preservation, and pool interface behavior before release.
4. Inventory every active ZCU node and the pool's ZCU process, including executable paths, service names, data directories, versions, and rollback binaries.
5. Produce a reviewed release from the merged commit and verify its checksum independently. Do not deploy this workspace's candidate binary.
6. Upgrade non-mining nodes first and verify sync and identical chain tips. Upgrade the pool's ZCU process with the same reviewed release; do not alter stratum, other coin daemons, wallets, or container identities.
7. Before activation, prove actual merged-mining work creation and submission on an isolated test chain across 68,919 → 68,920 → 68,921, including 30-second work responses, canonical block import, exact state balances and rewards to the new wallet. The pool must use the importing `eth` AuxPoW path: the separate `consensus/scrypt` verification-only API returns a legacy hard-coded chain ID and a successful verification does not import a block.
8. Account for hard-coded activation not appearing in the fork-ID/config-compatibility schedule. Verify exact versions on every peer and do not rely on fork discovery alone to separate old nodes after activation.
9. After activation, verify block 68,919 uses all legacy rules, block 68,920 uses all new rules, all nodes share the same tip, and the first new reward reaches the confirmed wallet.

If any gate fails, postpone activation before the network reaches block 68,920. Postponement requires coordinated replacement of the hard-coded schedule in every binary; there is no runtime activation switch. Do not improvise a rollback across an already-activated incompatible rule set.

## Not yet verified

- The Nov 29 full baseline-source audit has been received; it does not approve the combined candidate. Candidate-specific external audit and source review remain required.
- No reviewed release has been published.
- No live node or pool process has been upgraded or restarted.
- No real merged-mining block has been accepted with this candidate.
- The exact activation clock time remains dependent on pre-activation block production.
