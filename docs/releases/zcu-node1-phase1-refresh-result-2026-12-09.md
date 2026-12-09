# ZCU node1 Phase 1 refresh — result and auditor request (2026-12-09)

Read-only refresh ran on node1 (`ip-10-7-3-195`) at 02:47:52 UTC. Nothing was changed.

## Results
- Process: exactly one geth (PID 868711), user `zcu`, unit `zcu-mainnet-geth.service` active, no drop-ins.
- Layout matches node-zcu: `User=zcu`, `ExecStart=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh` (wrapper), datadir `/mnt/data/zcu-mainnet/geth-datadir`.
- Binary SHA256 `50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77`, build `Geth/v1.10.26-stable-0060dcca`.
- `--zcu.rootkey` and `--zcu.authkey` both present.
- HTTP API `eth,net,web3,txpool,scrypt` — no admin namespace; peers were read over IPC.
- Chain ID 90031273, legacy payout `0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe` at height 1, no zcuUpgrade.
- Syncing false; head 73161 `0xbc19d9c66ad1c2ecaa9bbfde7197edb3b236997758e65043ae6bb21241c3bd98`, independently matched on rpc.zerochill.com.
- No connection to or from 44.221.253.136; both zcu-rpc-sg rules for it removed at 02:46 UTC (address not in account).
- No fatal/panic/crit messages in the last 30 minutes.

## Peers (4, all inbound)
| Peer | ID | Remote |
|---|---|---|
| node2 | 5086a904…9864 | 10.7.16.154:32922 |
| node3 | 7d833ca7…7c69 | 10.7.36.88:60700 |
| pool | c4cac9c1…a9ca | 100.51.160.163:34588 |
| node-zcu | f2ed0e85…be7c | 165.232.175.40:42302 |

**Correction for the auditor:** the auditor expected node2 outbound from node1; live, node2 is **inbound** (node2 dialed node1). All four IDs are present. After restart, node1 will not dial out to anyone in this listing, so recovery depends on all four peers redialing node1, as they did for DigitalOcean (node-zcu peers redialed) — request the auditor confirm the 10-minute return gate under this direction.

## Request
Approve node1 Phase 1 only: remove only `--zcu.rootkey` from the wrapper, restart `zcu-mainnet-geth.service` without daemon-reload, keep binary/authkey/zcu user, require the same four IDs within 10 minutes and rpc.zerochill.com answering with the same client and current tip within five minutes. Bobby's separate approval also required. Pool refresh (all three AWS nodes) will be rerun right before restart.
