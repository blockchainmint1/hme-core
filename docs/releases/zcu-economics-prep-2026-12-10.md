# ZCU economics preparation — draft genesis, Yiimp change list, test host

Prepared December 10, 2026. **Preparation only: no deployment, activation, publication, host change or pool change is authorized by this document.** The pool move to `hme_pool_clean` comes first; this file prepares what comes after it.

## What this preparation found

The economics change does **not** need a new client build. The release every ZCU host already runs — `v1.10.26-zcu-review2`, SHA-256 `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`, source commit `a73df0087d8175b743e42a71a3b95533cea1f7fc` — already reads the upgrade schedule from the genesis file. That is the same release whose serialized config carries the inert `zcuUpgradeCoinbase` field the Phase 2 gates were widened to accept.

So activation is a **published genesis plus a coordinated re-initialization of every host**, not a binary swap. The schedule is still unreviewed for activation, and the 30-second cadence has never been run on a live-shaped chain, so nothing here is scheduled.

## The four genesis fields

Names and types are taken from the `ChainConfig` struct in `public/patches/zcu-review2.patch` (`params/config.go`, `json:"..."` tags). Draft file: `docs/releases/zcu-economics-draft-genesis-2026-12-10.json`.

| Genesis field           | Type         | Draft value                        | Meaning                                                       |
| ----------------------- | ------------ | ---------------------------------- | ------------------------------------------------------------- |
| `zcuUpgradeBlock`       | `*big.Int`   | `999999999` (placeholder)          | First block where the new rules apply. Absent = upgrade off.  |
| `zcuUpgradeCoinbase`    | address      | `0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82` | Required mining wallet from that block on.          |
| `zcuUpgradeReward`      | `*big.Int`   | `35333333330000000000` wei         | 35.33333333 ZCU per block, one sixth of 212 rounded **down**.  |
| `zcuUpgradeTargetSpacing` | `*uint64`  | `30`                               | 30-second target spacing, from 180.                           |

Everything else in the draft is byte-for-byte the published genesis: chain ID 90031273, the legacy `scrypt.requiredCoinbaseAddress` / `requiredCoinbaseActivationHeight` pair, and the same genesis header values. The published `public/zcu/mainnet-genesis.json` (SHA-256 `ca0c93c7e2777ef59b6fc3546c1c5f4ab917e856e6a0bc6a59e84e0bae3e0c8e`) is untouched and carries no schedule.

Rules the live release enforces on this block (`CheckConfigForkOrder`): the four fields must appear together — parameters without a height are rejected, a height without all three parameters is rejected; the chain must be Scrypt-only; the height must be a positive uint64; the coinbase must be non-zero; the reward and spacing must be positive.

## Derived in code, not in the genesis

- Difficulty retargets **every block** after activation (legacy: every 40 blocks).
- The LWMA window is **60 post-activation blocks**; blocks before activation never enter the window, and missing startup samples are filled as virtual 30-second solves at the activation difficulty.
- The activation block divides the parent's difficulty by `180 / 30 = 6`, so the same hashrate produces roughly six times as many blocks. A parent difficulty below six keeps difficulty one.
- All four values are folded into the peer fork checksum at activation, so a node with different economics separates from the network at that height instead of silently diverging.

## Placeholder height, and what replaces it

`999999999` is the workspace convention for an unannounced activation height. At the current tip (73,682 range) it is inert, and because it is a future fork it does not change today's peer compatibility. It is a drafting marker only: **never publish a genesis carrying a placeholder**, and never re-initialize a live host with it. The published genesis will carry the announced height, and that published file is the one every outside node must use.

## Effect once active

| Rule                   | Before                                  | After                                        |
| ---------------------- | --------------------------------------- | -------------------------------------------- |
| Required mining wallet | `0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe` | `0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82` |
| Target block spacing   | 180 seconds                             | 30 seconds                                   |
| Static block reward    | 212 ZCU                                 | 35.33333333 ZCU                              |
| Difficulty adjustment  | Legacy 40-block interval                | LWMA-1 every block, up to 60 post-activation |
| Expected issuance/day  | 101,760 ZCU                             | 101,759.9999904 ZCU (0.0000096 lower)        |

Coinbase maturity stays 20 blocks, so expected maturity time drops from about 60 minutes to about 10 minutes. Any app that waits on a block count needs review before activation.

## Consequence for the per-host config gates

After a host is re-initialized with the economics genesis, its serialized `chainConfig.json` contains the four scheduled fields instead of the zero-valued coinbase. The Phase 2 gate that accepted "baseline + `zcuUpgradeCoinbase` = 0x0…0" must be replaced with a gate that accepts **exactly** baseline plus these four values, and rolls back on any other difference. That change belongs in the activation runbook, not here.

## Yiimp change list

Bobby owns the Yiimp database, wallet and Stratum migration; the pool move to `hme_pool_clean` happens before any economics edit so the change is made once, on the new host. Observed pool facts used below: `zcu-adapter-v6.service`, adapter `/opt/zcu-adapter/adapter-v6.py` (318 lines, SHA-256 `0b265eb1…559e`) talking to geth at `127.0.0.1:8747`, Stratum logs under `/var/stratum/`, and work requests through `scrypt_createAuxBlock`.

1. **Pool mining wallet → the new address.** Consensus rejects a block whose coinbase is not the scheduled address, so the pool must mine to `0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82` from the activation block. Key custody is Bobby's; no key material belongs in this packet.
2. **Coin record: block cadence and retarget settings.** The ZCU coin row's target spacing / block-time constant and any difficulty-retarget settings must match 30 seconds and per-block LWMA. Exact column names and current values come from the live coin row — not guessed here.
3. **Confirmations and maturity math.** Coinbase maturity is 20 blocks; with 30-second blocks that is ~10 minutes instead of ~60. Pool-side confirmation counts, pending-block handling and any block-count waits need review at the new cadence.
4. **Payout thresholds and payout cadence.** Six times as many blocks per day at the same daily issuance changes luck variance, round length and thresholds. Values are Bobby's call, informed by the 30-second test run.
5. **Stratum: verify, don't rewrite.** Work comes from the daemon's `scrypt_createAuxBlock`, which is height-aware in the running release, so no Stratum code change is expected. Confirm the Stratum config holds no hard-coded 180-second or 212-ZCU constant. Standing rule: never modify Stratum during a daemon upgrade.
6. **Adapter behavior across the switch.** The adapter self-disarms after five consecutive geth failures. The re-initialization window will trip it, so verify its re-arm path explicitly rather than assuming a restart fixes it, and keep adapter and Stratum out of the re-init sequence.
7. **Database and ledger.** Any height-based or confirmation-based bookkeeping in the Yiimp database must tolerate the cadence change and the payout-address change. Migration to `hme_pool_clean` is checked before economics is applied.
8. **Other coins untouched.** The pool serves other coins; only the ZCU coin record, its adapter and its daemon change.

## Test host for the 30-second run

Recommendation: a **fresh disposable Ubuntu 24.04 EC2 instance** (t3.small or t3.medium is enough for a Scrypt chain), isolated data directory, draft genesis with a **low test height** (for example block 5) so the new rules engage immediately, and the release binary at SHA `5549e78a…92f0`.

Why not an existing host: `hme_pool_clean` is the replacement pool and must stay clean until its own audited cutover; the five production hosts must not be re-initialized for a test; the previous outside-sync throwaway is pending deletion confirmation, so it is not a known-good box. Ubuntu 24.04 matches the approved rehearsal target and the live pool.

What the run must prove before any height is announced: blocks arrive near 30 seconds; LWMA stays stable across at least 200 post-activation blocks including the padded startup window; the reward is exactly 35.33333333 ZCU; only the new wallet's blocks are accepted; a node with different economics is rejected at the fork boundary.

## Order from here

1. Pool move to `hme_pool_clean` (outline already prepared; Bobby's migration readiness is the gate).
2. Review this draft genesis and the Yiimp change list.
3. 30-second run on the fresh test host with a low test height.
4. Yiimp merged-mining rehearsal against that chain.
5. Announce the height, publish the economics genesis, update the per-host config gates.
6. Coordinated re-initialization of all five hosts plus the pool, each with its own approval.
7. Activation, then outside confirmation at the fork height.
