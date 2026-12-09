# ZCU node3 Phase 1 refresh — result and auditor request (2026-12-09)

Read-only refresh ran on node3 (`ip-10-7-36-88`) at 21:52:46 UTC. Nothing was changed.

## Passed
- Unit `zcu-mainnet-geth.service`, User=zcu, wrapper `/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh`, no drop-ins; one geth.
- Binary hash 50e5f657…bff77, build `0060dcca`; rootkey and authkey present.
- HTTP 127.0.0.1:8747 and WS 127.0.0.1:8748, APIs `eth,net,web3,debug,txpool,admin,scrypt` (loopback only).
- Chain ID 90031273, legacy required coinbase 0xe3aa…bdfe; syncing false; head 73541 0xfc2a1031…22bd.
- Four peers: node2 5086a904… outbound (10.7.16.154), node1 50fae3df… outbound (10.7.3.195), pool c4cac9c1… inbound, node-zcu f2ed0e85… inbound. Matches the auditor's expected directions.
- No connection with 44.221.253.136; no fatal/panic/crit in 30 minutes.

## Blocker: explorer already stale
- `sudo docker ps` returned no running containers (docker is present).
- External check at 21:49 and again ~21:54 UTC: scan.zerochill.com (52.54.211.140) returns HTTP 200, but its newest indexed block is **73,249 at 06:50:08 UTC**, while the chain is at 73,541+. The explorer stopped indexing ~15 hours before this restart and is not caused by Phase 1 (node1 restart at ~03:00 UTC predates it and indexing continued until 06:50).
- The auditor's "scan.zerochill.com serves normally" (21:39) reflects the page answering, not current indexing.

## Requested decision
The node3 rollback gate "new block indexed within 15 minutes" cannot pass while BlockScout is stopped. Options:
1. Investigate and restart BlockScout first (separate, read-only diagnosis then approved fix), confirm indexing resumes, then run node3 Phase 1 with the gate as written.
2. Run node3 Phase 1 with the explorer gate replaced by node-only gates (four peers within 10 minutes, new block imported, common-height hash match), and treat the explorer as a separate repair.
Recommended: option 1, so the explorer gate keeps meaning something.

## Owner decision (Bobby, 21:56 UTC)
scan.zerochill.com (BlockScout on node3) was not set up or maintained by us and will be retired; its stopped state is out of scope. Our explorer is the ZCU mempool host `zcu_mempool_api` (i-0fcd708368ac831b0, Ubuntu 24.04, t3.small, 32.195.14.151 / 172.31.32.109, Default VPC). Bobby chooses **option 2**: node3 Phase 1 judged on node-only gates; drop the BlockScout indexing gate and do not repair or restart BlockScout.

Request to auditor: confirm node3 Phase 1 YES with gates — same four peer IDs within 10 minutes (node1/node2 redialed by node3, pool/node-zcu redial it), new block imported, common-height hash matching node-zcu.honest.money and rpc.zerochill.com, binary 50e5f657…, build 0060dcca, rootkey only removed, no fatal/panic. Not yet verified: whether the mempool host reads from node3; if it does, its brief outage during restart should be noted.
