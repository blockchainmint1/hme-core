# ZCU full audit — owner review and source handoff

## Decision and scope

Bobby paused all ZCU network upgrades on Nov 29, 2026. The old block 68,920 target and Nov 30 clock estimate are withdrawn. No release, merge, activation, node restart, pool change, genesis rewrite or balance recount is authorized by publishing preparation to GitHub. The old isolated build script fails closed. The original patch remains byte-identical historical evidence, not a deployable schedule.

Reviewed inputs: `ZCU_Geth_Audit.md` (Nov 29, @Mr Gray) and its accompanying pasted summary. The auditor examined the MainNext source package, not the live network or our combined candidate. Canonical `main` is a877cbb27062ff7f42f8336075a911d1dc18ed4b; `MainNext` is 5c4af2e1f6f81fe0bc03dbe63e740731bc5f37c9. MainNext adds bootstrap/documentation artifacts, not consensus changes. Source findings therefore matter to the candidate, but the audit is not candidate approval or proof of a live exploit.

## Findings and compatibility assessment

| Finding | Assessment | Impact of proposed remediation |
| --- | --- | --- |
| H1: certificate bypass | Priority security issue. Source checks the certificate signature only; no CA rejection, validity dates, node identity binding or revocation. The auditor reports reproducing acceptance of the shipped root certificate; that probe has not been independently rerun here. | Tightening this can disconnect every legitimate node using existing certificates. Inventory actual flags/certificates, decide open vs permissioned, then stage issuance and compatibility tests before enforcement. Do not blindly rotate the root or disable peering. |
| H2: multiple child commitments | Priority consensus review. `VerifyAuxPoWProof` uses `bytes.Contains` for child commitment; the auditor reports one proof accepted for two child headers. Source corroborates the permissive commitment check; exploit probe not rerun here. | A single commitment/position rule or standard AuxPoW tree may reject existing Yiimp payloads and historical blocks. Determine accepted historical proof shapes, preserve historical validity, and test real pool work before choosing a future enforcement boundary. No retroactive invalidation without separately approved evidence. |
| H3: old geth networking | Old 1.10.26 base is confirmed. Auditor identifies CVE-2023-40591 and CVE-2024-32972; exact applicability and upstream fix diffs need focused verification. | Prefer evaluating focused backports first; a current-geth port is not automatically small or safe because upstream consensus, APIs, storage and miner paths changed substantially. Require sync, RPC, wallet/explorer and merged-mining regression tests. |
| C1: fixed payout / issuance | Centralized custody is a genuine operational risk, but the required wallet is an intentional requested chain policy, not automatically a bug to remove. Bobby confirmed control of the NEW proposed destination; current old-wallet custody has not been re-confirmed in this review. | Do not remove the required wallet, add a halving/end height or invent a cap without Bobby's economic decision. Hardware/multisig custody and recovery planning merit review; multisig support must be tested for this EVM chain. The planned address rotation does not by itself solve custody risk. |
| M1/M3: only pool sealing and difficulty behavior | Source constructor sets AuxPoW-only on startup. Candidate LWMA addresses slow periodic retargeting but does not restore solo sealing or provide proof of stall recovery. Its one-second startup response can raise difficulty about 30x. | Restoring solo sealing changes block production and needs explicit selection, mining tests and timestamp/difficulty review. Do not add emergency difficulty drops without a consensus threat model. |
| M4: large extraData | Worth addressing after confirming real accepted AuxPoW proof sizes. | Arbitrarily capping at 8 KiB or requiring parsed proofs for all old blocks may break sync or real merged-mining proofs; inventory sizes and activation behavior first. |
| M5/M6: work map and stale submits | Source corroborates an unbounded `auxWorks` map and no removal in the importing API. Pool accounting concerns need integration reproduction. | Bounded lifetime and idempotent duplicate success must preserve valid in-flight shares and distinguish known canonical vs stale side blocks. Test retention boundaries and actual Yiimp behavior. |
| L1/L2/L3/L4/L5: docs, provenance and defaults | Reasonable housekeeping, with caveats: our generated public APIs already exclude admin/debug; old bootstrap examples do not prove live exposure. Old binary strings differ and do not establish exact deployed binary equivalence. | Correct docs/ports and reproducible provenance after review. Do not change live users, ports, data ownership, network constants or services merely because examples differ. Test genesis sync and chain-ID isolation; avoid noisy upstream rewrites. |

### Important maturity correction

The baseline exposes `coinbaseMaturity = 20` to the pool; the auditor identifies it as advisory, not an enforced on-chain spending lock. Previous candidate notes calling the expected 60-to-10-minute change a maturity duration should be read as a pool-policy/confirmation expectation, not an enforced chain lock. Verify pool behavior and application confirmation counts before 30-second targets.

## Recommended review order (no remediation implemented)

1. Assess H1, H2 and exact upstream networking exposure against source plus real runtime configuration. Any temporary network containment needs an explicit, peer-preserving plan.
2. Confirm old-wallet custody and decide the intended open/permissioned model; preserve the proposed NEW destination and economics unless Bobby changes them.
3. Agree with Bobby which fixes to implement and which to defer, with compatibility evidence per item.
4. Produce focused patches and failing-then-passing regression cases, including historical validity, two-node genesis sync and real importing pool submissions.
5. Re-audit the revised combined candidate, choose a NEW future activation height, coordinate every node and the pool, and only then approve a release and rollout.

## Source publication boundary

The repository handoff contains the original consensus patch (including its Go regression tests), the disabled isolated build recipe, the delivery tests and these review notes. These are review artifacts; they do not modify the default branch's active consensus files. Use a separate review branch and draft pull request. No automatic workflow, release binary, tag or deployment is included. The old activation must be replaced before applying a candidate for release.

Original candidate patch SHA-256: `6186a5dc903b689a8648e21003a07d76544b314ceb85fc2a264ceaebb33157e2`.

The previous candidate's passing local tests remain historical evidence only. For this hold, rerun the delivery tests, including execution proving the old build recipe exits with code 1 before downloads/package changes. Preserve the final workspace and repository commit IDs in the auditor handoff.

## Repository delivery attempt and blocker

Using Bobby's GitHub API connection, repository/branch/source-tree reads succeeded. The attempted Git tree upload returned HTTP 403: the `blockchainmint1` organization restricts OAuth App access. The provider explicitly reports correct credentials but organization policy blocking third-party access. This is not evidence of a missing token scope and reconnecting is not the remedy. An organization owner must approve the connection's OAuth application under GitHub organization settings, Third-party access / OAuth app policy.

No tree upload, new repository commit, branch or pull request was completed. The prepared materials remain in this workspace and the auditor handoff. After organization approval, retry source-only review publication; do not merge, tag or release. Neither existing branch was changed.

## Hold verification

Seven ZCU delivery tests passed, including actual execution of the old build script returning code 1. Shell syntax and workspace diff whitespace checks passed. Browser verification confirmed the ZCU page says no activation is scheduled, the Chains card shows the audit hold, and the downloaded build recipe stops before package/download side effects; no page errors were observed. These checks verify the hold, not the auditor's exploit probes or the live fleet.