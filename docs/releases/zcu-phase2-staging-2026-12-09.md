# ZCU Phase 2 — staging the audited binary (method A)

Auditor decision (Dec 9 2026, recorded in the ZCU Upgrade 68920 Review): **A** — one clean
build on a disposable host, published as a GitHub release asset, verified by hash on each host
in a side path. Staging changes nothing live; each swap is a separate yes, pool last, firewalls unchanged.

Constant: `RELEASE_SHA256=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`
Tag: `v1.10.26-zcu-review2` → commit `a73df0087d8175b743e42a71a3b95533cea1f7fc` only. No branch changes.
Owner approvals needed (Bobby): the tag/release, and the disposable Ubuntu 24.04 build host.

## Step S1 — disposable build host (never a production machine)
Run the recipe in `zcu-open-network-step-2026-12-06.md` verbatim (named branch, TZ=UTC), then:
```bash
H=$(sha256sum /tmp/zcu-release/out/geth | awk '{print $1}')
[ "$H" = 5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0 ] || { echo "STOP: hash $H"; exit 1; }
docker run --rm -v /tmp/zcu-release/out:/out golang:1.21.13-bookworm /out/geth version | tee /tmp/zcu-release/out/version.txt
grep -q 'a73df008' /tmp/zcu-release/out/version.txt && grep -q '20261129' /tmp/zcu-release/out/version.txt || { echo 'STOP: commit/date'; exit 1; }
(cd /tmp/zcu-release/out && sha256sum geth > SHA256SUMS)
```
Upload only after PASS. Release notes: commit a73df008, the recipe (branch release-a73df008, TZ=UTC),
"open-peering release, no activation schedule". Assets: `geth`, `SHA256SUMS`. Token is typed on the
host (`read -s`), never pasted in chat; host is terminated afterwards.

## Step S2 — each of the five hosts (side path only)
```bash
bash <<'P2_STAGE'
set -euo pipefail
C=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
U=https://github.com/blockchainmint1/hme-zcu-geth/releases/download/v1.10.26-zcu-review2/geth
S=/opt/zcu-phase2; sudo mkdir -p "$S"
sudo curl -fsSL --proto '=https' -o "$S/geth.a73df008.part" "$U"
H=$(sudo sha256sum "$S/geth.a73df008.part" | awk '{print $1}')
[ "$H" = "$C" ] || { sudo rm -f "$S/geth.a73df008.part"; echo "STOP $(hostname): hash $H"; exit 1; }
sudo mv "$S/geth.a73df008.part" "$S/geth.a73df008"; sudo chmod 0755 "$S/geth.a73df008"
id zcu >/dev/null 2>&1 || { echo "STOP $(hostname): no zcu user"; exit 1; }
sudo chown zcu:zcu "$S/geth.a73df008"
date -u; hostname; sudo sha256sum "$S/geth.a73df008"; "$S/geth.a73df008" version
echo "P2 STAGE OK $(hostname) — running geth untouched"
P2_STAGE
```
Order: node2 → node-zcu → node1 → node3 → pool. A mismatch stops that host. Send all five outputs to the auditor before the node2 swap.

## Owner approval
Bobby approved both (Dec 9 2026 23:57 UTC): tag/release `v1.10.26-zcu-review2` at a73df008, and a disposable Ubuntu 24.04 build host (terminated afterwards).

## Build attempt 1 (Dec 10 2026 00:29 UTC)
Stopped before hash check: `fork/exec bin/go: no such file or directory`. With GOFLAGS=-trimpath the
build helper `go run build/ci.go` cannot locate the Go toolchain (empty GOROOT). Nothing uploaded.
Retry adds `-e GOROOT=/usr/local/go` (the image's own default location); source, image, branch, TZ and
flags unchanged, and the fixed-hash gate still decides.

## Build attempt 2 (Dec 10 2026 00:35 UTC)
Build PASSED gate: HASH 5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0, Version 1.10.26-zcu-review2,
Git Commit a73df0087d8175b743e42a71a3b95533cea1f7fc, Git Commit Date 20261129, go1.21.13.
Upload failed safely (GitHub 401, no release created): the token prompt read from the script's own stdin.
Upload-only retry re-checks the hash and reads the token from /dev/tty.

## Release published (Dec 10 2026 00:37 UTC)
Release v1.10.26-zcu-review2 (id 476011090). Tag verified independently via GitHub: refs/tags/v1.10.26-zcu-review2 -> a73df0087d8175b743e42a71a3b95533cea1f7fc.
Assets: geth 44164344 bytes, GitHub digest sha256:5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0; SHA256SUMS.
Next: side-path staging to /opt/zcu-phase2/geth on all five hosts, compared to the constant. Nothing live changed.
