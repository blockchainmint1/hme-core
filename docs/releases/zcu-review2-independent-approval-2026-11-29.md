# ZCU review2 — independent approval and operational release gates

**Nov 29, 2026 — code baseline approved; release and activation remain on hold.**

## Decision and immutable identifiers

The third-party auditor approved **review2 as the code baseline for a release candidate**. This is not approval to merge, deploy, choose an activation height, or restart the pool.

- Repository: `blockchainmint1/hme-zcu-geth`
- Approved review commit: `6a857f8043510a78de77774c546c83623e5aa224`
- Draft evidence PR: https://github.com/blockchainmint1/hme-zcu-geth/pull/1
- Base commit: `a877cbb27062ff7f42f8336075a911d1dc18ed4b`
- Canonical patch: `public/patches/zcu-review2.patch`
- Verified local patch SHA-256: `d59f58d0fb267deb94b4ee05b43f9b06b0cbba76f8519ac13faefcbf4d24e8fd`
- Proposed wallet: `0xa17442A688d38875063F46FD3ae2BA2f2e4A8C82`
- Proposed reward: exactly `35333333330000000000` wei, or 35.33333333 ZCU
- Proposed target spacing: 30 seconds, replacing 180 seconds
- Activation: **none scheduled; withdrawn block 68,920 must not be used**

The workspace patch fingerprint and repository review-tree commit were checked while recording this approval. The independent test results below are the auditor's reported evidence, not tests rerun in this workspace during this review.

## Repository record — published Nov 29, 2026

This approval record and the operational runbook are published in the review branch at commit `b1285e544140db1a4671933b3d968373b0c7a13d`, folder `review/zcu-review2-approval-2026-11-29/`: `README.md`, `independent-approval.md`, `release-gates.md`, and `SHA256SUMS`. The branch front page now links the approval record and shows the audit-remediation row as approved. Draft PR #1's description was updated to match. All five uploaded files were read back through the repository API and matched their local bytes; `main` remains `a877cbb27062ff7f42f8336075a911d1dc18ed4b`.

## Independent evidence reported by the auditor

1. The compressed and uncompressed package checksums matched, and the 34-path patch applied cleanly to the base.
2. All nine affected Go packages passed tests and `go vet` under Go 1.21.13. The private real-Scrypt rehearsal passed with configured 7 ZCU rewards.
3. The auditor fetched and imported all **68,487 mainnet blocks** with full consensus verification. The resulting tip matched both public nodes. Repeating the import with a future schedule at block 100,000 produced the identical tip, demonstrating unchanged historical validation in that rehearsal.
4. All **68,486 historical mined blocks** passed the new single-positioned-commitment rule. The largest observed AuxPoW `extraData` was 749 bytes, below the future 8 KiB cap; no historical proof had multiple commitments.
5. Direct probes rejected duplicate and misplaced commitments after activation while retaining legacy behavior before activation.
6. Both networking backports matched their upstream changes. The auditor confirmed the zero-count header-request underflow existed in this base and could otherwise request the entire header chain.
7. Certificate gating was absent, while old certificate flags remained accepted and ignored for startup compatibility.

This closes the exact-patch code-review gate and the historical import/payload-compatibility gate. It does not replace running the actual Yiimp process or an open two-node peer rehearsal.

## Non-blocking remarks — disposition

- **Exact reward integer:** accepted as a release-runbook requirement. Write `35333333330000000000` directly as a decimal JSON integer. Do not pass it through floating-point tools. Verify the stored value through `admin.nodeInfo` after every genesis initialization.
- **Serialized zero address:** no change required; validation treats an unset wallet as absent.
- **Integer activation divisor:** no change required for the proposed 180-to-30-second transition, which divides exactly by six.
- **Bootstrap certificate cleanup:** not applicable to Bobby's selected `hme-zcu-geth` review tree at commit `6a857f80`. Its recursive repository tree contains no `zcu-mainnet/` paths and no tracked PEM/key/certificate files. Do not invent a cleanup commit for artifacts that are not in this repository. Re-check any separately sourced operator bundle before release.
- **Old-wallet balance:** the auditor observed about 829,983 ZCU remaining at block 68,486 against 14,519,032 ZCU minted to the old wallet, with the difference transferred out. This is attributed auditor evidence and is consistent with Bobby's custody/accounting confirmation; it is not a new independently queried balance in this workspace.

## Remaining operational release gates

### 1. Owner wallet verification — complete

Bobby explicitly confirmed at **03:48 UTC on Nov 29, 2026** that the full EIP-55 destination `0xa17442A688d38875063F46FD3ae2BA2f2e4A8C82` exactly matches the wallet he controls, character by character. This closes the exact-address checklist item; it does not schedule activation or authorize deployment.

### 2. Actual Yiimp process rehearsal

Run the real pool ZCU process against an isolated test chain across a low configured activation. Exercise actual `CreateAuxBlock`/`SubmitAuxBlock` traffic, duplicate submission behavior, stale work, and independent block import. Confirm old and new wallet/reward/spacing behavior at the boundary. Do not restart or reconfigure the production pool or stratum for this rehearsal.

Historical payload compatibility is already approved; live-process compatibility is still open.

### 3. Open public two-node synchronization

Start two isolated review2 nodes without certificate credentials, establish an ordinary public devp2p connection, and synchronize the chain. Include one legacy-configuration startup with stale certificate flags to prove they are ignored. The auditor's full import proves historical consensus compatibility, but not live peer negotiation.

### 4. Pool and explorer confirmation policy

Preserve the existing approximately 60-minute wait: 20 blocks at 180 seconds before activation, 120 blocks at 30 seconds after activation.

**Do not switch to 120 blocks days early.** Under the current 180-second cadence that would temporarily create an approximately six-hour wait. Prefer height-aware policy (20 before activation, 120 from activation); if the operator software cannot do that, coordinate the cutover with activation and document the operational risk. No geth constant can enforce external pool/explorer policy.

### 5. Integrate the approved source and reproduce the release

Draft PR #1 is an evidence package; it does **not** apply the 34 source changes to `main`. Merging that evidence PR alone would not produce an upgraded node.

After operational rehearsals and explicit merge approval, create a source-integration branch by applying the exact approved patch to `a877cbb2`, verify the resulting 34 paths and hash, obtain review of the integration diff, and merge without bypassing protections. Build the release from that merged source commit and independently reproduce its checksum. Do not build a release merely from the review-artifact commit.

### 6. Coordinated binary and genesis rollout

Inventory and upgrade all six expected processes: node1, node2, node3, `rpc.zerochill.com`, `node-zcu.honest.money`, and the pool's ZCU process. Preserve wallets, data directories, service identities, and unrelated coins/stratum.

Each process needs both the reviewed binary and `geth init` using the amended genesis. Back up configuration first and rehearse the exact migration. Verify matching chain ID, genesis hash, `zcuUpgradeBlock`, coinbase, exact reward integer, and target spacing through `admin.nodeInfo`. A binary-only or genesis-only upgrade risks a fork.

### 7. Activation and postponement

Choose a new height only after the preceding gates and final sign-off. Leave at least 72 hours after the last node upgrade, calculate the height from the then-current tip and observed pre-activation cadence, and prepare a reviewed postponement binary before announcing it. Do not reuse 68,920 or its withdrawn date estimate.

After activation, verify the last legacy block, first upgraded block, one shared tip, first payment to the new wallet, exact reward, 30-second target behavior, stable LWMA startup, and healthy peer/pool/explorer operation.

## Scope boundary

No live node, pool, stratum, explorer, wallet, DNS, production configuration, release, or funds were changed while recording this audit. Broader dependency modernization, custody hardening, and optional solo-sealing recovery remain separate follow-up work, not silently claimed as completed by this approval.

Part of the [honest.money ecosystem](https://honest.money) · [Terms](https://honest.money/terms) · [Privacy](https://honest.money/privacy) · [Manifesto](https://honest.money/manifesto)
