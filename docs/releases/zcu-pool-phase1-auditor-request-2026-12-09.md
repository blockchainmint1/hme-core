# ZCU pool Phase 1 — auditor restart decision request (2026-12-09)

Please give an explicit yes/no for **pool Phase 1 only**. Two read-only refreshes ran (22:16:49 and 22:18:29 UTC); nothing changed.

## Evidence
- Host `ip-172-31-83-232`, unit `zcu-mainnet-geth.service`, User=zcu, ExecStart is wrapper `/opt/zcu-mainnet/bin/start-mainnet-geth.sh` (bash, not inline) → wrapper-only edit, **no daemon-reload**. Rootkey and authkey are both on wrapper line 6 (long flag line); mining flags on following lines.
- Binary `/opt/zcu-mainnet/bin/geth` 3b90e83aa2580ff7e6eef3c5ac245d345eb29e90fc4260feac06464d8e70e25c; client `Geth/v1.10.26-stable/linux-amd64/go1.21.13` (no commit suffix — baseline for this host).
- Process flags: `--zcu.rootkey`, `--zcu.authkey`, `--mine --miner.threads 1 --miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe`; HTTP 127.0.0.1:8747, WS 127.0.0.1:8748, APIs `eth,net,web3,debug,txpool,admin,scrypt`.
- Chain ID 90031273, legacy required coinbase; eth.mining true, coinbase 0xe3aa…bdfe; syncing false.
- Peers three, all outbound: node2 5086a904… (34.204.141.211), node1 50fae3df… (34.203.169.66), node3 7d833ca7… (52.54.211.140).
- `scrypt_createAuxBlock("0xe3aa…bdfe")` over loopback returned work hash 43efbe70…, target 0000…197e62f3…, chainid 90031273, difficulty 2695547678, targetSpacing 180. (First attempt omitted the required address argument and was rejected; harmless.)
- **Yiimp location: same host.** `/var/stratum/stratum scrypt` (user ubuntu) and `/opt/yiimp-api/dist/server.js`. Stratum log 22:18:12–22:18:38 shows createAuxBlock refreshes and LTC coinbases carrying the ZCU aux commitment (merged with LTC); earlier lines show parent shares below ZCU target (normal).
- **The only RPC client of geth is `zcu-adapter-v6.service`** (`/usr/bin/python3 /opt/zcu-adapter/adapter-v6.py`, root, active since 2026-10-03 13:06 UTC, described "non-blocking, fail-loud"), holding a persistent loopback connection to 8747.
- Recent blocks, all mined by 0xe3aa…bdfe: 73542 @22:05:43? see raw ts 1796853143, 73543 1796853568, 73544 1796853652, 73545 1796853781, 73546 1796854016 (22:06:56 UTC). Gaps 1–7 min; none since 22:06:56 at 22:18 (12 min, within normal variance at 180 s target with current hashrate).
- No fatal/panic/crit in 30 minutes.

## Questions for the auditor
1. The adapter's reconnect behaviour after a geth restart is unverified. Proposed gate: adapter still `active` (same or restarted PID) and stratum logging a fresh `ZCU scrypt_createAuxBlock` within 2 minutes. If the adapter does not recover, **hold and report**; restarting the adapter is not covered by this approval. Agree?
2. Given observed gaps up to ~12 minutes, is 15 minutes for a mined block right, or should it be 30 minutes with the hold-and-report rule unchanged?
3. Rollback restores only the wrapper and restarts only `zcu-mainnet-geth.service`; never stratum, the adapter, yiimp-api, other coins or the database. Confirm.

## Auditor decision (22:24 UTC): YES — pool Phase 1 only
Chain reached 73,548 at 22:19:18 (legacy wallet) after the 12-minute gap. Gates: adapter active + fresh stratum `ZCU scrypt_createAuxBlock` within 2 min of geth answering, else hold and report (adapter restart outside approval). Before the window, read the adapter's reconnect logic read-only; if it dies loudly Bobby decides beforehand whether he will restart it. Mined block: 15 min soft (re-verify createAuxBlock, stratum refresh, adapter active, shares accepted; if all hold keep waiting), 30 min hard. Rollback: wrapper + `zcu-mainnet-geth.service` only. Other gates unchanged. Bobby's approval and presence required.
