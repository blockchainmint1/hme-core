# ZCU EC2 peer rehearsal: bounded test-only timeout correction

## Observed failure

Bobby's Ubuntu 24.04 EC2 log shows certificate-free peering on both nodes, a real Scrypt block 1 mined after 167.752 seconds, and the follower importing that block. Block 2 then exhausted the test helper's seven-minute wall-clock allowance. The run failed after 588.55 seconds with exit 1. This does **not** establish the activation wallet/reward checks passed, and it does not establish a production difficulty defect. CPU capacity/credits were not measured.

## Limited correction

`public/install/zcu-ec2-peer-rehearsal-v2.sh` extracts the unchanged, checksum-pinned merged source at `a73df0087d8175b743e42a71a3b95533cea1f7fc` into a unique disposable directory. It verifies the original test file, changes exactly one line in `eth/zcu_upgrade_rehearsal_test.go` (7-minute proof allowance to 20 minutes), then verifies the resulting file. The full test limit is 75 minutes. The original v1 delivery remains unchanged.

No production source, proof target, difficulty algorithm, reward, peer rule, nonce-search bound, cache-retention rule or assertion is changed. The original ten-minute API work cache is unchanged: the inspected implementation prunes on work registration, not on the isolated test's submit; this test does not register another work item while solving its current proof. This is still not an actual Yiimp process test.

Logs remain visible and are retained in a unique owner-only file in the user's home directory. Module files are writable on download; cleanup also makes only the run's temporary files owner-writable. Original nonzero status survives cleanup. A failed cleanup makes an otherwise successful script exit nonzero. A lock refuses overlapping v2 runs.

The test still requires three real parent proofs, the production downloader, identical tips, peers remaining connected across test activation and independent wallet/reward readback. Its existing log wording “14 ZCU each” is a known wording defect: the assertions require 7 ZCU per upgraded test block and 14 ZCU total. It is not production reward configuration.

## Hold

## Validation and published delivery

- Seven focused Python delivery/cleanup tests passed; shell syntax passed.
- A fresh copy of the merged source differed in exactly one file, `eth/zcu_upgrade_rehearsal_test.go`, and exactly one line. Every production file matched byte-for-byte.
- The modified real two-node rehearsal passed locally in **348.90 seconds**, mining all three real proofs, matching synchronized tips and independently checking the test wallet/reward switch. This was a sandbox rerun, not the owner's Ubuntu 24.04 EC2 result, and did not exercise a proof lasting longer than seven minutes.
- Published evidence-branch commit: `726927fb05afb309e229849bc027e7828601d44f` in `blockchainmint1/hme-zcu-geth`, folder `review/zcu-ec2-peer-v2-2026-11-29/`. The public raw script download was fetched and matched byte-for-byte.
- Script SHA-256: `4f5d8f0117880b52f18b4bf4e7fa64a8aec824df6eca7dcad15f2c81a5c89208`.
- Protected main read back unchanged at `a73df0087d8175b743e42a71a3b95533cea1f7fc`.

### Owner rerun (same prepared EC2 server, normal ubuntu user)

```bash
curl --fail --location 'https://raw.githubusercontent.com/blockchainmint1/hme-zcu-geth/726927fb05afb309e229849bc027e7828601d44f/review/zcu-ec2-peer-v2-2026-11-29/zcu-ec2-peer-rehearsal-v2.sh' -o /tmp/zcu-ec2-peer-rehearsal-v2.sh &&
printf '%s  %s\n' '4f5d8f0117880b52f18b4bf4e7fa64a8aec824df6eca7dcad15f2c81a5c89208' /tmp/zcu-ec2-peer-rehearsal-v2.sh | sha256sum --check --strict &&
bash /tmp/zcu-ec2-peer-rehearsal-v2.sh
```

Return the final PASS/FAIL output and exit code. Do not launch a second test while the first is running. Download and checksum failures prevent execution.

No release, tag, mainnet activation, installed binary, live chain, pool, service, firewall or security-group change is authorized. Actual Yiimp rehearsal remains blocked on replacement HME Pool readiness. EC2 pass evidence remains pending the owner's rerun. A longer allowance is not a guaranteed pass and cannot replace auditor sign-off.