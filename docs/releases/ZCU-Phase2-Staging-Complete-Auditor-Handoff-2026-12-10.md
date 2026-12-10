# ZCU Phase 2 — Staging complete on all five hosts (2026-12-10)

Release: v1.10.26-zcu-review2 (GitHub release id 476011090), tag -> a73df0087d8175b743e42a71a3b95533cea1f7fc.
Build host (disposable Ubuntu 24.04) produced 5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0, Git Commit Date 20261129, before upload. GitHub asset digest matches. Build host and one-day token deleted by owner.

Recipe note: GOROOT=/usr/local/go was added to the container env because `go run build/ci.go` under GOFLAGS=-trimpath could not locate the toolchain (attempt 1 stopped, nothing uploaded). The output still matched the fixed hash.

Each host: HTTPS download to /opt/zcu-phase2/geth.download, compared to the constant (not SHA256SUMS), moved to /opt/zcu-phase2/geth, owned by zcu, version run as zcu.

| Host | UTC | Staged sha256 | Version / commit / date | Running geth (unchanged) |
|---|---|---|---|---|
| node2 ip-10-7-16-154 | 00:41:19 | 5549e78a…92f0 | 1.10.26-zcu-review2 / a73df008 / 20261129 | 50e5f657d0a081cb… |
| node-zcu (DO) | 00:41:56 | 5549e78a…92f0 | same | 92e2c7cd941485ff… |
| node1 ip-10-7-3-195 | 00:42:22 | 5549e78a…92f0 | same | 50e5f657d0a081cb… |
| node3 ip-10-7-36-88 | 00:42:39 | 5549e78a…92f0 | same | 50e5f657d0a081cb… |
| pool ip-172-31-83-232 | 00:43:09 | 5549e78a…92f0 | same | 3b90e83aa2580ff7… |

Nothing live changed. Firewalls unchanged. Requesting: approval to prepare the node2 Phase 2 swap runbook (swap is a separate yes/no per host, pool last).
