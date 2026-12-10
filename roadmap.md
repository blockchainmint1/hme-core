# Next up (post v0.26.1)

Archive of the v0.26.1 rollout: docs/releases/v0.26.1-rollout.md

## Loose ends from v0.26.1

- [ ] node-mempool: close 50001 (plaintext wallet-server), keep 50002
- [x] Nov 23 audit: correct TXC default/fallback to v0.26.2, verify both public archive checksums, correct Hetzner node3 seed, remove compiled public Python caches and reconcile historical approval notes.
- [ ] Nov 23 audit: verify GitHub token revocation — requires account-owner confirmation or authoritative token status; an unchecked note is not proof the token is still valid.
- [ ] Nov 23 audit: review public node-report projection and workspace permissions with compatibility tests before restricting access; no permission changes approved in this quick-fix pass.
- [ ] Nov 23 audit: add environment-file and Python-cache repository exclusions — .gitignore is platform-managed and cannot be edited here; .env is generated and remains untouched.
- [ ] Clean stale node identities off the Monitor (old pre-upgrade names still listed)
- [x] Remove node-omni build box from the active fleet and diagram at Bobby's request; preserve history and owned-node exclusion.
- [ ] TXC Pool: add segwit rules to its swap-script canary; pool runs hand-started — move to a service
- [ ] Delete temporary build droplets (keep one 22.04 + one 24.04 builder)
- [ ] First real Send To Many on mainnet (with TXC Web Wallet / TXC Tokens)

## Resilience

- [ ] Backup public RPC off AWS (OVH) + HTTPS, then site failover
- [ ] Tor hidden-service node

## ZCU combined network upgrade

- [x] Dec 9: node2 Phase 1 completed by Bobby; original binary/rootkey-only launcher diff, same four peers and unchanged config checks passed; block 73146 hash independently matched rpc.zerochill.com at 01:54:02 UTC. See docs/releases/zcu-node2-phase1-result-2026-12-09.md. No other host or Phase 2 authorized.
- [x] Dec 9 02:06 UTC auditor accepted node2 Phase 1 and independently matched blocks 73145/73146; next scope is node-zcu Phase 1 preparation only, with node2 post-restart hash/connections, three outbound DO peers and pool AWS-peer evidence.
- [x] Dec 9: node-zcu read-only refresh passed original hash/build, legacy economics, sync and exact three outbound AWS peer checks; block 73153 independently matched public RPC. Node2 post-restart hash/four connections and pool's three AWS peers also passed. Evidence: docs/releases/zcu-node-zcu-phase1-auditor-request-2026-12-09.md.
- [x] Dec 9 auditor approved node-zcu Phase 1 only and acknowledged User=zcu/wrapper layout with no daemon-reload; rollback now explicitly covers 60-second service, original running hash, three IDs within 10 minutes, new public-matching block within 15 minutes, config and fatal/panic gates.
- [x] Dec 9 02:26 UTC: Bobby completed node-zcu Phase 1; original running binary, authkey/zcu user, exact three AWS peers and config passed, block 73157 independently matched public RPC. Evidence: docs/releases/zcu-node-zcu-phase1-result-2026-12-09.md. No rollback or other host change.
- [x] Dec 9: auditor accepted node-zcu and approved node1 Phase 1 only; Bobby confirmed the stale 44.221.253.136 address was released, removed both obsolete zcu-rpc-sg allowances, and passed node1's read-only refresh and four-peer preflight.
- [x] Dec 9 03:00 UTC: Bobby completed node1 Phase 1 without rollback; original running binary, authkey/zcu user, exact four peer IDs and config checks passed, rpc.zerochill.com returned with the same client, and block 73163 independently matched both public RPC services. Three of five hosts are through Phase 1. Evidence: docs/releases/zcu-node1-phase1-result-2026-12-09.md. Auditor acceptance pending; node3, pool and Phase 2 remain unauthorized.
- [x] Dec 9: replace backup checksum wildcards with explicit filenames and normalize quoted head before numeric comparison; five regressions passed and Bobby's corrected Step 1 succeeded at 01:44:14 UTC.
- [x] Dec 9: correct escaped-newline peer counting in both node2 Phase 1 collectors; tested four/three peers and changed identities; same four IDs returned after the restart.
- [x] Dec 6 21:51 UTC auditor review: correct the stale no-re-init explanation and prepare current firewall-evidence collection instructions; no runtime changes.
- [x] Submit collected node2 refresh and firewall evidence for auditor's node2-only decision; packet recorded evidence gaps and auditor approved only node2 Phase 1 under fresh-check conditions. This is not full-fleet firewall certification.
- [x] Dec 6: replace withdrawn open-network rev3 with draft rev4 after Bobby approved documentation only: two restarts per host, rootkey-only removal on original binaries first, authkey removal and reviewed binary swaps second; baseline peer checks, phase-aware rollback, firewall gate and two attended pool pauses. No servers changed.
- [x] Dec 6 21:42 UTC: apply Bobby-approved build-recipe amendment (named release branch and UTC), record independently reproduced release SHA256 5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0, and prepare node2's Phase 1 checklist/read-only refresh; no server restart authorized or performed.
- [x] Dec 10 01:22–02:25 UTC: Phase 2 complete on node2, node-zcu, node1, node3 and pool (v1.10.26-zcu-review2); pool mined 73637. Site updated a95549d.
- [x] ZCU public opening (Dec 10): public peering opened on node1/node2/node3/node-zcu with the pool excluded; certificate-free operator files published, outside sync proven, five hosts checked and the sixth host identified. Pool discovery stays off.
- [x] Retire scan.zerochill.com: BlockScout stopped and disabled at 04:19:59 UTC with backup retained; geth stayed running and later read back block 73,670 with five peers. Bobby chose to keep scan connected directly to the separate Lovable ZCU mempool project instead of rolling DNS back. Independent 04:26 checks over IPv4 and IPv6 confirmed scan 301 → mempool root and final 200. This supersedes the node3-hosted redirect/certificate-renewal and 30-day DNS-deletion plan; retain the Lovable records while the redirect is wanted. PostgreSQL/Docker cleanup is separate and was not done. Evidence: docs/releases/zcu-explorer-retirement-runbook-2026-12-10.md.
- [ ] ZCU economics activation (30 s, 35.33333333 ZCU, new wallet): fresh audit, pool test, announced height with 1–2 weeks' notice — cannot be done tonight.
- [x] ZCU Change A (8080 close, SSH to Instance Connect) executed 03:11 UTC: all three groups now 80/443 from anywhere + 22 from 18.206.107.24/29 only; fresh Instance Connect logins succeeded on node1, node2, node3; rpc.zerochill.com answered 73,648; node3 30-day audit shows zero accepted logins outside Instance Connect. Evidence: docs/releases/zcu-change-a-result-2026-12-10.md.
- [x] node3 root key "zcu-main" (RSA 2048 SHA256:/G0+7jD6i2HOqKkBRYVmTkkvv4qw4TPLtKygP6d2Eds): removed 03:13 UTC after root-only backup; no saved root keys remain and fresh Instance Connect access was already verified.
- [x] Removed the same owner-unrecognized `zcu-main` fingerprint from node1 and node2 root authorized_keys at 03:19 UTC; root-only backups retained, no saved root keys remain, and no service or firewall changed.
- [x] Bobby recognized and approved keeping node-zcu's different ED25519 key named `bobby@Bobbys-MacBook-Air.local` at 03:18 UTC; it remains the only saved login key there. Pool has no usable saved login keys.
- [ ] (superseded) Execute ZCU open-network rev4 after refreshed firewall/config/peer preflights pass and Bobby, who is also the pool operator, approves attended live maintenance; auditor procedure sign-off and independent release fingerprint are recorded. No economics activation is included.
- [x] Nov 29 continue review-only remediation after Bobby's "keep going": publish zcu-review2.patch at d59f58d0 and GitHub draft PR #1 commit 6a857f8043510a78de77774c546c83623e5aa224; single-child commitments, bounded extraData, focused p2p fixes, pool retention/idempotency, fail-closed difficulty, and private regressions included. Nine Go packages/tests+vet, 14 delivery tests, clean reconstruction and real 194.59-second private rehearsal passed; no merge or deployment.
- [x] Implement Bobby's Nov 29 03:18 UTC choice of an open public ZCU network in review2: certificate gating removed, stale certificate flags ignored, migration/public-handshake regression and documentation included; review only, no live configuration change.
- [x] Confirm old-wallet custody and accounting: Bobby explicitly confirmed on Nov 29 at 03:16 UTC that the old mining wallet is controlled and its approximately 14.5 million ZCU historical mining balance is accounted for; no keys or funds were requested or moved.
- [x] Move wallet, reward and target spacing into validated per-chain configuration in review2; no mainnet fallback, parameter-sensitive post-activation peer IDs and compatibility checks, private 7 ZCU custom-wallet rehearsal, and legacy behavior when unscheduled.
- [x] Independent auditor verified all 68,486 historical mined blocks satisfy review2's future single-commitment rule; largest AuxPoW extraData 749 bytes, below the future 8 KiB cap. Actual Yiimp process rehearsal remains separate.
- [x] Inspected Bobby's HME Pool project read-only at snapshot commit a98fcc4c on Nov 29: source baselines and reviewed patches exist, but the new-host checklist allows only LTC/DOGE at this stage, holds TXC/ISK, and keeps ZCU separate and last. The current five-patch set only adds ZCU to an RPC-mode source allowlist; the two older `zcu-yiimp-patch/` compatibility patches are not in that reviewed set and contain obsolete live-server instructions. No Yiimp installation, production access or stratum change.
- [ ] Run the actual Yiimp ZCU process against an isolated test chain across a low activation only after the replacement pool project is ready; no production pool or stratum restart is authorized. Bobby confirmed the current pool is Ubuntu 22.04 and the replacement after the Yiimp incident will be Ubuntu 24.04, so the fresh rehearsal targets 24.04.
- [x] Bobby created the fresh Ubuntu 24.04 EC2 rehearsal server and ran the checksum-verified merged-source setup on Nov 29; pasted output reports binary `/opt/zcu-rehearsal/bin/geth-zcu-review3`, Go 1.21.13, and exact protected main commit a73df0087d8175b743e42a71a3b95533cea1f7fc. No Yiimp, live-chain data, service, firewall or port change was reported.
- [x] Validate and publish EC2 peer v2 correction after owner's block-2 seven-minute timeout: exactly one test-only helper line changes to 20 minutes per proof; whole-test cap 75 minutes, visible owner-only logs, lock and failure-preserving cache cleanup. Seven delivery tests and real two-node test passed locally in 348.90 seconds. Evidence branch commit 726927fb05afb309e229849bc027e7828601d44f; public script SHA256 4f5d8f0117880b52f18b4bf4e7fa64a8aec824df6eca7dcad15f2c81a5c89208 verified byte-for-byte; main unchanged.
- [x] Complete Ubuntu 24.04 EC2 two-node v2 rehearsal — Bobby returned PASS (563.45 seconds) and exit code 0 on Nov 29; three real proofs, certificate-free sync and test-only wallet/reward switch confirmed. No live changes or Yiimp installation authorized.
- [ ] Set pool/explorer confirmations to 20 before activation and approximately 120 from activation, preferably height-aware; do not switch sixfold early under 180-second blocks and accidentally create a six-hour wait.
- [x] Nov 29 approved review-only fixes: standalone zcu-review1.patch, padded LWMA startup, nil-disabled configurable activation, fork-ID/compatibility tests, real three-block importing-path rehearsal with independent matching tips, and publication to existing hme-zcu-geth draft PR #1 at cb3ed5dae062fbada3f4bf4652d4f6e26ba3f252. Six Go packages and ten delivery tests passed; no live rollout, certificate migration, or duplicate-child AuxPoW remediation.
- [x] Nov 29: pause all ZCU updates at Bobby's request; withdraw block 68,920 and the Nov 30 activation estimate, retain the candidate only as review evidence, and block the old build entry point.
- [x] Share prepared ZCU review artifacts in Bobby's selected blockchainmint1/hme-zcu-geth repository: draft PR #1, review/zcu-audit-hold-2026-11-29, commit ec09e6ad014f872f1fb5382b00d8f505abd08d1d. Six review-only files; active source and main unchanged. New connection resolved the earlier delivery blocker. No merge, tag, release or deployment.
- [x] Review the full Nov 29 audit with Bobby and implement his selected review2 remediations: open public peering, duplicate-commitment prevention, focused upstream networking fixes, old-wallet confirmation, and pool safety. Real Yiimp validation and broader resilience/modernization decisions remain separately listed release gates.
- [x] Rerun supplied Nov 29 probes in isolated candidate source: root certificate accepted; same parent work accepted for two children; lagged LWMA simulation reproduces difficulty 600 → 100 → 17 → 11 and fast startup blocks. Canonical disk patch checksum matches; no live changes, no probe skips.
- [x] Implement padded LWMA startup and configurable rehearsal activation after Bobby's approval; explicit failing-then-passing lag regression, peer-ID/config compatibility cases, exact arithmetic and six seeded simulations passed. Private production API/worker import and independent InsertChain rehearsal passed; no production fork-ID wiring was needed because correctly named fields are reflected.
- [x] Independent auditor approved exact zcu-review2 patch at GitHub commit 6a857f80 as the release-candidate code baseline: nine-package tests/vet and private rehearsal passed; all 68,487 historical blocks imported to matching tips with and without a future schedule. See docs/releases/zcu-review2-independent-approval-2026-11-29.md.
- [x] Nov 29: publish the approval record, owner wallet confirmation, and release-gate runbook to the hme-zcu-geth review branch at commit b1285e544140db1a4671933b3d968373b0c7a13d (folder review/zcu-review2-approval-2026-11-29); branch front page links it and draft PR #1's description records the approval. Five files read back and matched their local bytes; main unchanged.
- [x] Complete open-public two-node peer/sync rehearsal: two independent nodes with separate data directories and real TCP listeners connected with no authentication certificate configured on either side, then the follower reached the miner's tip through the production downloader and independently confirmed the wallet and reward switch across activation. Three real Scrypt parent proofs mined; passed in 257.92 seconds. Nine-package suite and vet still pass.
- [x] Publish review3 evidence to the hme-zcu-geth review branch at commit 9370a3770bdd115dcb3aaf7598e1bfbcb3a379e5 (folder review/zcu-review3-2026-11-29): 35-path superset patch b5c2f95e95a9240894d7feb2a6adb0fec0819e8ade6c9da2081cb804ddfddcbb, rehearsal harness, evidence record and SHA256SUMS. Six files read back and matched their local bytes; main unchanged at a877cbb2; draft PR #1 title and description updated. No merge, tag, release, deployment or activation.
- [x] Bobby confirmed at Nov 29 03:48 UTC that EIP-55 wallet 0xa17442A688d38875063F46FD3ae2BA2f2e4A8C82 exactly matches his controlled destination, character by character; this does not schedule activation.
- [x] Apply the exact approved source tree through protected PR #2 and merge after Bobby's explicit approval: source commit 089f680d9807906891e554f21f761cc4abb92298, merged main a73df0087d8175b743e42a71a3b95533cea1f7fc. Downloaded merged source matched the tested 35-path tree byte-for-byte; nine Go packages, vet and a fresh geth build passed. No tag, release, deployment or activation; Yiimp and Ubuntu 24.04 rehearsals remain separate gates.
- [x] Publish the merge record and checksum-pinned Ubuntu 24.04 EC2 setup script to the evidence branch at commit 95a553cccd58e1a080991ab023a58beb2da5bfef; four files read back byte-for-byte. Closed superseded evidence-only draft PR #1 to prevent an accidental paperwork-only merge; preserved its branch and history.
- [ ] Rehearse coordinated reviewed binary plus amended-genesis init on node1, node2, node3, rpc.zerochill.com, node-zcu.honest.money and pool ZCU; verify every value through admin.nodeInfo. No live rollout yet.
- [ ] Choose a new activation only after release sign-off and fleet readiness, at least 72 hours after the last node upgrade, with a postponement binary ready; withdrawn 68,920 stays unused.
- [x] Record Bobby's proposed future reward destination: `0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82` (Nov 21, 2026); valid-length hexadecimal address, not yet activated.
- [x] Confirm Bobby controls the destination's keys and can access received ZCU — explicitly confirmed Nov 21, 2026 at 20:07 UTC; no private keys requested or shared.
- [x] Prepare one combined consensus patch: required payout address, 30-second target block cadence (down from 180 seconds), 35.33333333 ZCU reward (down from 212 ZCU), and 60-block LWMA-1; preserve historical rules before activation.
- [x] Translate Bobby's requested approximately 24-hour rollout into activation block 68,920 — Nov 29 sample at block 68,450 averaged 187.575 seconds, putting activation near Nov 30 02:13 UTC; block height, not clock time, controls activation.
- [x] Match canonical source to running node programs — live DO reports a877cbb, AWS RPC reports 0060dcca, and canonical a877cbb explicitly replaces the corrected last-good 0060dcca source; MainNext adds documentation/bootstrap artifacts only.
- [x] Build candidate and run local historical payout/timing/reward preservation, activation boundary, wrong-address rejection, LWMA and pool-interface tests — consensus, miner and eth Go tests passed; binary reports 1.10.26-zcu-68920.
- [ ] Publish and deploy only after actual Yiimp and open-peer rehearsals, source integration, merged-commit release reproduction, and coordinated fleet readiness; code audit approval alone does not authorize rollout. Do not change stratum or other coin services.

## ZCU consolidation assessment

- [ ] Simplify ZCU firewall rules after the audited open-network migration: separate public P2P/web access from private RPC and operator SSH, remove verified redundant rules only after all attached groups and affected hosts are checked. Shared group confirmed on node1/node2/node3; temporary AWS and DO restrictions separately approved and reported applied, with baseline connections preserved. Final public opening and simplification remain unapproved.
- [ ] Review AWS bill and inventory VPC paid services (VPN, endpoints, NAT gateways, public IPs) before recommending removal — needs current AWS resource/dependency inventory
- [ ] Inventory services and dependencies on AWS RPC, boot/validator, explorer/validator, and the mempool — requires read-only output from the boxes
- [ ] Verify consensus, active block producers, boot peers, and explorer dependencies before proposing any shutdown

## Approved audit quick fixes

- [x] Connect ISK chain page to current node reports and label the morning scan as historical — browser verified all four healthy 1.1.3 nodes, real 22:45–22:46 UTC check-ins, and no mobile page overflow.
- [x] Enroll DO ISK RPC (node-isk) with its own key and 15-minute reporter — first report confirmed Nov 3 at 22:30:53 UTC.
- [x] Enroll new ISK node2 (isk-node2-new) — first report confirmed Nov 3 at 22:35:18 UTC; version 1.1.3, synced at 125455, 4 peers, no failures or warnings.
- [x] Upgrade ISK mempool API's daemon to public 24.04 v1.1.3 — Nov 3 output confirms upgrade passed at 125462, settings/data preserved, Docker container identities unchanged; 3 peers and no warnings in first report.
- [x] Enroll ISK mempool API as isk-mempool-api with its dedicated key and 15-minute reporting — first report confirmed in database Nov 3 at 22:46:19 UTC, healthy at 125462 with 3 peers and no failures or warnings.
- [x] Lock monitor poll and configure privately signed callbacks on the existing 15-minute scheduler
- [x] Require per-node credentials for reports and update the reporting agent
- [x] Token self-enrollment endpoint (/api/public/hooks/node-enroll): proof-of-possession against the node's server-only secret, per-IP throttle, generic rejections — so a box can enroll by presenting its key without the key touching chat
- [ ] Enroll existing node agents — every TXC + ZCU box stopped reporting Oct 25 when the locked endpoint went live; each needs its own secret + enrollment + agent install
- [x] Enroll the new ISK node1 (isk-node1-new) — secret ISK_NEW_NODE1_REPORT_TOKEN exists; box self-enrolls via the install script; confirm a report lands in node_reports
- [x] Verify release downloads and remove plaintext compatibility-package downloads
- [x] Remove the obsolete Send To Many patch copy
- [x] Stop storing passwords in short install links, restrict creation, and revoke old links
- [x] Harden ZCU installer HTTP and WebSocket API defaults
- [x] Verify security tests, shell syntax, ZCU output, and anonymous endpoint denial
- [ ] Signed-in short-link check — no matching Bobby account/session available
- [ ] Publish hardened endpoints and installers — waiting for explicit publish request
- [ ] Add .env ignore rule — .gitignore is platform read-only
- [ ] ZCU source alignment — waiting for confirmation of the canonical live source
- [ ] Public fleet information policy — waiting for Bobby's visibility decision

## v0.27.0 candidates

- [x] Checkpoint security — shipped in v0.26.1 (checkpoint 362,494); add newer checkpoints each release
- [ ] Rolling checkpoint: nodes reject reorgs deeper than 2,000 blocks (~4–5 days); keep one hardcoded checkpoint per release for new nodes
- [ ] Multi-OP_RETURN / larger payloads so wallets can send to more than 7 receivers per tx
- [ ] Reproducible build + published release hashes on /code

## ISK upgrade (planned)

- [x] Private yiimp archive transferred Nov 3 23:09 — 9,206,036 bytes confirmed in protected relay; prepare guarded download/swap with pinned archive, mining API checks and cleanup.
- [x] Run guarded yiimp swap and inspect final live output — Nov 3 23:13 output confirms private 1.1.3, blocks/headers 125472, mining RPCs present, no warnings, settings and stratum/other coin processes unchanged; relay copy removed; backup /root/isk-pool-v113-q56w8xi3/backup.
- [x] Confirm yiimp ISK peers reconnect — Nov 3 23:15 output shows 2 peers, blocks/headers 125472, initialblockdownload=false, verificationprogress=1 and no warnings.
- [ ] Diagnose ISK post-swap mining stall and verify accepted pool work, then activation block 125544 — public tip 125472 at 23:33; stratum healthy. Pool RPC 1.1.3, 2 peers, no warnings; bare GBT probe missed mweb/segwit rules. Source audit: v1.1.3 registers createauxblock/submitauxblock, legacy getauxblock commented out; verify actual pool RPC method before concluding incompatibility. Need corrected template probe and actual AuxPoW work/submission evidence; no stratum restart or blind rollback.
- [ ] Upgrade yiimp's ISK daemon only using verified private Ubuntu 22.04 v1.1.3 at 125544 — Nov 3 23:00 output confirms Ubuntu 22.04.5, iskanderd.service (ubuntu), executable /home/ubuntu/Fork-Upgrade/binaries/isk/iskanderd, CLI iskander-cli beside it, conf /home/ubuntu/.iskander/iskander.conf, datadir /home/ubuntu/.iskander; live 1.1.1 synced at 125468, one peer, no warnings. Nov 3 23:01 private archive /root/isk-v113-both22-125544-NmQ7jBPI/checked-archives/isk-PRIVATE-MINING-amd-ubuntu22-v1.1.3.zip verified SHA256 72bdc2e80a7eda377cf186ff18e6201239f99adeb0af060950cecf67bf372cd8, manifest private/22.04/125544. Awaiting protected transfer with existing RELAY_TOKEN; stratum and other coin daemons stay unchanged.
- [x] Restore ISK mempool chain-data access after resize — Nov 3 23:24 graceful ISK-only restart restored 172.17.0.1:15739; Docker-before-ISK ordering saved, containers untouched. External browser verifies all previously failing block/difficulty/chart requests now HTTP 200, visible tip 125472, recent blocks, charts and 3 mempool transactions. Future reboot ordering not yet exercised.
- [ ] Upgrade and enroll node1.iskandercoin.com (Ubuntu 24.04.4 confirmed by Bobby) — collect live process, CLI and data paths first; defer pending OS restart until node health and safe restart procedure are verified
- [ ] Check and harden node1 access before rollout — awaiting attached AWS security groups, listening ports and host firewall output; preserve fresh browser-console access and required peer/RPC connections
- [x] Prepare ISK reporting support in shared agent v2.7 — ISK binaries, port 25366, service/path overrides, no false missing-multisend warning; four reporter tests passed
- [ ] Install authenticated 15-minute reporting on each ISK node (not build-only boxes) — blocked on each live daemon path/hostname and explicit credential enrollment; publishing updated agent and live Monitor readback still required
- [x] ISK tracking page at /code/isk
- [ ] New payout address KLajK41L4iswXWwP3YckFePYRnxWNKCdtc at activation block
- [ ] LWMA difficulty for ISK (3-min target)
- [ ] Port Send To Many to ISK, regtest first
- [x] Select ISK v1.1.3 payout + LWMA activation block: 125,544 — Bobby postponed both by 100 blocks; not deployed
- [x] Prepare three-build batch: isolated Ubuntu 22.04 PRIVATE-MINING, 22.04 public, 24.04 public; embedded 125,544 patch, tested matrix, shell/Python/payload and patch checks passed
- [ ] Run three-build batch on node2 and inspect all checks — needs Bobby to paste the delivered script; binaries not built here
- [x] Prepare 24.04-public-only alternative for node2 at 125,544; checked shell layers and payload syntax, refuses overlapping candidate jobs
- [ ] Resume node2 24.04 public build — Ubuntu setup finished, then os-release overwrote VERSION and tripped the guard before compilation; corrected continuation and regression tests prepared, awaiting Bobby's output
- [x] Prepare separate Ubuntu 22.04 private/public build script at 125,544 with corrected version guard; shell and release tests passed
- [ ] Run both 22.04 builds on a separate non-pool box — waiting for Bobby's available 22.04 build box and output; do not compile on yiimp
- [ ] Rebuild and retest revised 125,544 candidate; replace old-height delivery scripts before use — prior 125,444 binaries and scripts are superseded
- [ ] Confirm Ubuntu version on every ISK target and prepare matching private builds — current packaged build is Ubuntu 24.04; 22.04 unverified
- [x] Final node2 build at block 125,444 — Bobby's Nov 3 log: FINAL 1.1.3 BUILD AND TESTS PASSED, all four binaries OK, not installed or released
- [x] Replace unsafe packaging/upload instructions: checksum-verified PRIVATE-MINING archive, owner-only access, source-only GitHub script with no binary uploads
- [x] Package tested binaries privately — Bobby's Nov 3 output confirms PRIVATE PACKAGING PASSED; Ubuntu 24 archive remains private, not installed
- [x] Prepare the 125,544 pull-request script — isk-github-pull-request-v4.sh embeds the byte-identical tested patch (checksum-verified), branch/title/body at 125,544, source-only (no tag, master push or release); guard tests in public/patches/tests/test_isk_github_pr_script.py pass. Superseded v3, which still embedded 125,444
- [x] Publish v1.1.3 GitHub release with the verified public 24.04 archive — done; v2 release script reused the tag and verified identical assets on retry
- [ ] Upgrade every ISK node + pool before block 125,544 (mining node first) — needs revised tested builds and fleet access; postpone if rollout cannot finish safely
- [x] Build and verify both Ubuntu 22.04 builds at 125,544 — public non-mining and PRIVATE-MINING passed all checks on the build box; public zip awaits upload via isk-22-public-upload-v1.sh
- [ ] Provision replacement 24.04 node (hme-isk-node1-new, Ubuntu 24.04.5, x86_64, 38 GB/3.7 GB) — install script isk-new-node-install-v113-24-v1.sh ready (downloads published release, verifies checksum, config + systemd service, RPC localhost-only, P2P 25366); run after the release is published; then attach hme-node-locked SG and enroll reporting
- [ ] Consolidate ISK fleet to 2 AWS + 1 DO (keep mining Node[3] + RPC[1]; retire public Node[1]/[2] after peer check; new DO node; mempool_api role TBD)
- [ ] ISK: add recent mainnet checkpoint (only block 9,500 today)
- [x] ISK: verify existing upstream public mining lock — pinned configure.ac supports block-all-mining; batch verifies actual macro and RPC rejection before packaging
- [ ] ISK: 2,000-block rolling reorg limit alongside TXC v0.27
- [ ] ISK v1.1.3 = payout address + LWMA + node-isk seed (patch public/patches/isk-v1.1.3.patch); regtest test, pick block, push, build, upgrade
- [x] Open P2P 25366 on node-isk — external handshake and RPC verified after restart
- [x] Prepare isolated, disconnect-proof node2 candidate build script with pinned downloads and consensus unit tests
- [x] Run node2 build and candidate tests — Bobby's log confirms compilation, targeted tests and isolated startup passed; no installation or release
- [x] Run actual private block acceptance/rejection tests on node2 — Bobby's Nov 3 15:08 log confirms 151 blocks passed; payout boundary, wrong/split payout, invalid AuxPoW and wrong difficulty rejection verified; not installed or released

## Emergency TXC v0.26.2 theft fix

- [x] Remove retired TXC node3 from the active fleet list and diagram, retaining historical reports and owned-node exclusion.
- [x] Upgrade TXC mempool daemon to v0.26.2 / Omni 1.0.0 — Bobby’s output confirms restored balances, all three thefts invalid and expected invalid revoke at block 378220; supporting containers not targeted.
- [x] Enroll TXC mempool ip-172-31-31-107 — verified report Nov 5 02:06:59 UTC, Core 0.26.2 / Omni 1.0.0, synced at 378225, OK, zero warnings.
- [x] Upgrade TXC pool daemon/CLI to private 22.04 v0.26.2 — Nov 5 03:05 synced at 378246, Omni 1.0.0; three thefts rejected and audited balances restored. Wallet and original binaries backed up; stratum/other coins unchanged.
- [ ] Enroll TXC pool reporting — dedicated mapping and reporter-only installer prepared; needs saved key, publishing, installation and live report readback.
- [ ] Verify yiimp accepted a post-upgrade TXC block and logout survival; remove protected relay artifact after verification.
- [x] Record Nov 4 auditor approval to execute v3 (superseded by Nov 5 sign-off); add repeat-run guard, configurable wait, named failures, exact revoke evidence and portable package tests.
- [x] Document emergency v0.26.2 in /chains/txc release history with incident mechanism, canonical patch checksums, local-test limits, two-node approval requirements and bridge rollout gates.
- [x] Adopt checksum-verified auditor consensus replacement and additive unit-test wiring patch; add synced-only balance checks and same-tip consensus evidence to the installer.
- [ ] Submit exactly the two audited patches for protected GitHub review; tag v0.26.2 on the merge commit and build clean releases without EXTRA_PATCH — requires build-box execution and review.
- [x] Recorded Nov 5 C++ suite: two independent builds passed 6 tests / 24 assertions; see reconciled v0.26.2 auditor checklist. Not rerun Nov 23.
- [x] Recorded Nov 5 two-node recount approval at height 378191 and identical tip/Omni consensus hash; restored balances and invalid theft/revoke evidence are documented on /chains/txc. Historical, not a fresh fleet survey.
- [x] Auditor sign-off recorded Nov 5; individual fleet upgrades are recorded separately. This does not certify bridge reconciliation or every unknown network node.
- [ ] Rebuild token explorer index and resync bridge history; reconcile from block 378127, implement bridge payout/limits/version/consensus gates, and retain TX-A76706CA fraud hold until corrected history clears it — bridge changes belong to the bridge project; no resume before verification.

## TXC code review follow-ups (auditor review of v0.26.1, Nov 4)

- [x] F1 Send To Many range checks — fixed and audited in v0.26.2 (amounts pre-validated, so the remaining crash-checks can't be reached). Optional tidy-up later: turn those crash-checks into plain rejections.
- [ ] F2 CI: GitHub Actions build + make check + functional subset; require PRs and signed tags
- [ ] F4/F7/F14 Make regtest usable (node auth optional, LWMA respects no-retarget, coinbase rule asserts at startup)
- [ ] F3/F5/F6/F12 Decide node auth: fix properly or remove it plus window-wallet key material and the OpenSSL dependency
- [ ] F8/F9/F10 Next planned hard fork: shorter future-block-time limit, restore version checks, testnet threshold; written release notes
- [ ] F11 Address-index RPCs accept T…/M… addresses
- [ ] F13 Bump minimum chain work, assume-valid and add a post-364100 checkpoint each release
- [ ] F15 Housekeeping (debug logging, cache copy guard, README, stray files)
- [ ] F16 Move block-reward address to multisig with a rotation procedure (needs a hard fork)

## Chain content normalization

- [x] Share TXC/ISK/ZCU overview, current/next status, network facts and latest-report presentation; reconcile outdated release and rehearsal claims without changing network rules.
- [x] Verify all three pages on desktop/mobile and provide auditor handoff; all six page views render without runtime errors or document overflow, live TXC/ISK rows read back, ZCU explicitly shows no reports. No publishing before audit.

## ZCU progress page

- [x] Break ZCU work into seven areas covering economics, security, audit, source, peer testing, pool readiness and rollout; include evidence links and ten dated milestones.
- [x] Verify desktop/mobile progress sections and deliver auditor summary; seven areas, ten milestones and log navigation checked at 1259px/390px with no runtime errors or horizontal overflow. Publication remains held.

- [x] Dec 10 daytime: prepare replacement-pool review outline in docs/releases/zcu-replacement-pool-outline-2026-12-10.md; recorded starting evidence, required release/peer/API settings, separate approvals and non-overlapping cutover/rollback. No host changes; current Yiimp/wallet/Stratum readiness awaits Bobby.
- [ ] Pool move to hme_pool_clean: execute only after current migration readiness and exact commands are reviewed with per-step sign-off; release binary, discovery off, peers 31347 only from four public nodes, cutover not overlap, before economics. Bobby 13:52 UTC Dec 10: nothing moved yet — "not yet - we haven't done anything other than START to think about prepping the move", so Yiimp database, wallet and Stratum migration are still ahead of any pool command.
- [x] Launcher bootnodes on node2 → node1 → node3 completed with approved v3 SHA d42577f8e6b54b7d09126bfc0eec81df418203281b3f48a1263881413261dea8. Each reported five peers and public-matching blocks 73678/73680/73682. At 05:17 UTC the auditor independently confirmed all three hashes on both endpoints, tip 73682, release client, all three public bootnode settings and continued pool production; node-zcu stays static-only, pool and hme_pool_clean unchanged. Results and backups: docs/releases/zcu-bootnodes-rollout-2026-12-10.md.
- [x] Full bootnode raw outputs: Bobby declined to upload them (13:14 UTC Dec 10, "life goes on"). Record stands on supplied DONE excerpts plus the auditor's 05:17 independent outside confirmation; node1/node3 prior values were already shown read-only at 04:48 (private fleet IPs, not Ethereum defaults).
- [x] Economics preparation: drafted amended genesis with the four reviewed fields (`zcuUpgradeBlock` placeholder 999999999, `zcuUpgradeCoinbase` 0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82, `zcuUpgradeReward` 35333333330000000000, `zcuUpgradeTargetSpacing` 30), the Yiimp change list and the test-host recommendation in docs/releases/zcu-economics-prep-2026-12-10.md. The already-deployed release reads these fields, so activation needs no new binary; the published genesis stays byte-identical with no schedule. Six tests pass. Activation height still waits for the pool move and the 30-second run; no deployment authorized.
- [ ] Obtain mempool developer confirmation that PopAnchor and ZCUAirHockey display as verified on mempool.zerochill.com; node3 retirement remains gated on that confirmation.
- [ ] Verified-contract extraction from node3 database — auditor asked for the earlier read-only commands in parallel; locate exact commands before running.
- [ ] SSH prefix-list swap on node1/2/3 — independent approval; authorize prefix-list access first, then revoke the old rule, preserve AWS Connect, no restart.
- [ ] Confirm the outside-sync throwaway server was deleted; the auditor requested deletion after the successful proof, but no deletion output is recorded
