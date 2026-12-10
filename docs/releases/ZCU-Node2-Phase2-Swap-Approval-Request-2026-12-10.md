# ZCU node2 — Phase 2 swap: fresh pre-flight + runbook (approval request, 2026-12-10)

Runbook: ZCU-Node2-Phase2-Runbook-2026-12-10.md (workspace commit 002e66a). Step 1 ran on node2
`ip-10-7-16-154` at **01:02:58 UTC**; nothing live changed. (An earlier 01:01 attempt stopped at the
edit because the shell read the root-only backup as `ubuntu`; corrected, that empty-ended backup folder left in place.)

Pre-flight results:
- Live binary 50e5f657… (Phase 1 original); staged /opt/zcu-phase2/geth = 5549e78a…; service active; one geth; rootkey absent; not syncing.
- Binary perms root:root 755. Four peers: 50fae3df…, 7d833ca7…, c4cac9c1…, f2ed0e85….
- Config unchanged: chainId 90031273, required coinbase 0xe3aa1b92…bdfe from height 1, no schedule.
- Head 73617 0x514003ae05e2ff5f8844e0ffef25d12ae2817f294b54f52c3aa257de7c09e242.
- Edit counts exactly api=2 authkey=1 nat=1 nodiscover=1; candidate passes bash -n.
- Backup /mnt/data/zcu-mainnet/phase2-backup-20261210T010258Z: geth.orig 50e5f657…, launcher.orig 10dc81b0…, unit.orig 07f9f54d…, launcher.new f73969462f….

Token-level launcher diff (every other byte identical; bootnodes, ports, loopback binds unchanged):
- `--nat extip:10.7.16.154` -> `--nat extip:34.204.141.211`
- `--nodiscover` removed
- `--http.api` and `--ws.api`: `eth,net,web3,debug,txpool,admin,scrypt` -> `eth,net,web3,txpool,scrypt`
- `--zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem` removed

Note: Step 2 has a 30-minute freshness gate; if approval arrives after ~01:33 UTC, Step 1 is rerun and its output sent before Step 2.

Requested: yes/no for the node2 Phase 2 swap (Step 2) only.

## Raw Step 1 output
```text
Thu Dec 10 01:02:58 UTC 2026
root:root 755
50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69
c4cac9c1a0d5886dd4551ee836e328b3ad473fcad156da439d46a05c46f2a9ca
f2ed0e85ab58973f341d4e455c3e8948bf1bb30201076b6dc6a1f20f54f3be7c
"{\"chainId\":90031273,\"homesteadBlock\":0,\"eip150Block\":0,\"eip150Hash\":\"0x0000000000000000000000000000000000000000000000000000000000000000\",\"eip155Block\":0,\"eip158Block\":0,\"byzantiumBlock\":0,\"constantinopleBlock\":0,\"petersburgBlock\":0,\"istanbulBlock\":0,\"berlinBlock\":0,\"londonBlock\":0,\"scrypt\":{\"requiredCoinbaseAddress\":\"0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe\",\"requiredCoinbaseActivationHeight\":1}}"
73617 0x514003ae05e2ff5f8844e0ffef25d12ae2817f294b54f52c3aa257de7c09e242
edits: api=2 authkey=1 nat=1 nodiscover=1
50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77  /mnt/data/zcu-mainnet/phase2-backup-20261210T010258Z/geth.orig
10dc81b0361ec085d5ba392306e2253f859135e63dcf255c4972b262bdd23219  /mnt/data/zcu-mainnet/phase2-backup-20261210T010258Z/start-mainnet-geth.sh.orig
07f9f54dcfae5e2f2d5528d5fb6fc4679c81b55c5fcad428fc1d0cb31eef6b63  /mnt/data/zcu-mainnet/phase2-backup-20261210T010258Z/unit.orig
f73969462f8fce166424957ce7ab20f63f31f05a43dab420bae5c8c04d054fc5  /mnt/data/zcu-mainnet/phase2-backup-20261210T010258Z/start-mainnet-geth.sh.new
=== Launcher diff (must touch only authkey, nodiscover, nat extip, the two api lists) ===
5c5
< exec /mnt/data/zcu-mainnet/bin/geth   --datadir /mnt/data/zcu-mainnet/geth-datadir   --networkid 90031273   --port 31347   --nat extip:10.7.16.154   --syncmode full   --snapshot=false   --nodiscover   --bootnodes "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@10.7.3.195:31347,enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@10.7.36.88:31347"   --authrpc.addr 127.0.0.1   --authrpc.port 8751   --http   --http.addr 127.0.0.1   --http.port 8747   --http.api eth,net,web3,debug,txpool,admin,scrypt   --ws   --ws.addr 127.0.0.1   --ws.port 8748   --ws.api eth,net,web3,debug,txpool,admin,scrypt   --zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem
---
> exec /mnt/data/zcu-mainnet/bin/geth   --datadir /mnt/data/zcu-mainnet/geth-datadir   --networkid 90031273   --port 31347   --nat extip:34.204.141.211   --syncmode full   --snapshot=false   --bootnodes "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@10.7.3.195:31347,enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@10.7.36.88:31347"   --authrpc.addr 127.0.0.1   --authrpc.port 8751   --http   --http.addr 127.0.0.1   --http.port 8747   --http.api eth,net,web3,txpool,scrypt   --ws   --ws.addr 127.0.0.1   --ws.port 8748   --ws.api eth,net,web3,txpool,scrypt
P2 NODE2 STEP1 OK backup=/mnt/data/zcu-mainnet/phase2-backup-20261210T010258Z — nothing live changed; send output, do not run Step 2 until approved
ubuntu@ip-10-7-16-154:~$ ```
