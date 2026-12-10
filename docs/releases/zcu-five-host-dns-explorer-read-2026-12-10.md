# ZCU five-host check, key inventory, DNS and node3 explorer read — 2026-12-10 03:53 UTC

All read-only. Test box (9d3d2809…) is absent from every peer list (deleted).

| host | head | hash | peers | login keys |
|---|---|---|---|---|
| node2 | 73662 | 0x7c88a552…62b1 | node1, node3, pool c4cac9c1, node-zcu, **8abb2b5e@3.93.12.78** | root/ubuntu empty |
| node1 | 73662 | same | node2, node3, pool, node-zcu, **8abb2b5e@3.93.12.78** | root/ubuntu empty |
| node3 | 73662 | same | node2, node1, pool, node-zcu, **8abb2b5e@3.93.12.78** | root/ubuntu empty |
| node-zcu | 73662 | same | node2, node1, node3 | root: Bobby's MacBook ED25519 (kept by owner) |
| pool | — | — | output pending | earlier sweep: none |

Outsider: 8abb2b5e @ 3.93.12.78 (an AWS us-east-1 address) peers with node1/node2/node3 on the same head. It is not the test box. Owner asked whether it is his.

Developer/zcu-main: owner is the only operator and logs in only via AWS Connect; owner did not recognise zcu-main; removed from node1/2/3 with backups.

## zerochill.com DNS (Route 53, zone Z0144331167IWN83161V)
- scan.zerochill.com A 52.54.211.140 = node3 (BlockScout).
- rpc.zerochill.com and ws.zerochill.com A 34.203.169.66 = node1.
- node1/2/3.zerochill.com → their AWS addresses; api.mempool.zerochill.com → 32.195.14.151 (mempool host).
- Apex, www, explorer, mempool, chrome, gobble, mine → 185.158.133.1 (Lovable hosting). notify → Lovable NS. SES DKIM/DMARC present.
- ws-testnet.zerochill.com → 18.211.1.136 — not in our inventory; unverified.

## node3 explorer services
Running: zcu-blockscout-mainnet.service, docker, postgresql@16-main, nginx (public 80/443). geth on 31347; epmd 4369 listening on all interfaces (firewall not open to it per earlier inventory). No docker containers listed.
Retirement = remove scan record, stop/disable zcu-blockscout-mainnet, then postgres/nginx only if nothing else uses them; geth untouched.

Update 03:58 UTC: 8abb2b5ebff635a348d81c3c8f61d745cc44da204d6cc8532cc5a7811c9448d4 reports Geth/v1.10.26-zcu-review2/linux-amd64/go1.21.13, inbound to node2 (it dialed us). Owner does not recognise it; first seen after the 03:28 opening. Auditor asked whether it is theirs.

Update 04:01 UTC (owner AWS lookup): 3.93.12.78 = our own instance i-0ba4b574e2154e5a1 "hme_pool_clean" (private 172.31.37.58, launched 2026-11-28) — the replacement-pool host, not an outsider. It runs v1.10.26-zcu-review2 and dialed in after the 03:28 opening; it is not in the five-host inventory and must not mine.
18.211.1.136 (ws-testnet.zerochill.com) matches no instance or Elastic IP in the owner's account in this region: dangling DNS record; recommend deleting it so a stranger who later gets that AWS address cannot serve content under zerochill.com.

## Auditor 04:06 UTC
- Publication signed off against live core.honest.money files (commit 1514b73). Process note recorded: node-operator material waits for sign-off before going live.
- hme_pool_clean = sixth, non-public, non-producing node until the pool move has its own procedure: release binary 5549e78a…, static peers to four public nodes, discovery off, trimmed APIs, 31347 only from the four public nodes, cutover not overlap, old pool kept as non-mining rollback, move before economics.
- ws-testnet.zerochill.com deletion endorsed (owner's change).
- Old installer: added to this website project 2026-09-20 (commit 7edd7d8) and live since; headsortales ownership pending owner; per-client access logs for the hosted file are not available from the website hosting.
