# ZCU node-zcu Phase 1 — auditor restart decision request (2026-12-09)

## Request

Please give an explicit yes/no for **node-zcu.honest.money Phase 1 only**. This packet
contains only operator-supplied read-only command output plus one independent public
RPC comparison. No node-zcu restart, edit, backup, certificate change, binary swap,
firewall change or economics change has occurred. Bobby has not yet approved this
second restart; his separate approval remains required after your decision.

## Correction to the prior inventory

The live unit is `/etc/systemd/system/zcu-geth.service`, with no drop-ins. It uses:

- `User=zcu`, `Group=zcu` (not root);
- `ExecStart=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh` (a wrapper, not direct
  geth flags);
- `/mnt/data/zcu-mainnet` working/home directory.

Therefore the expected Phase 1 change is removal of only the rootkey option from the
wrapper, retaining authkey, both files, the `zcu` user/group, original executable and
all other options. The unit itself need not change, so no daemon-reload is expected.
Please acknowledge this correction explicitly in the restart decision.

## DigitalOcean refresh — 02:19:16 UTC

Host guard: `node-zcu`; collection shell ran as root while the geth process runs as
`zcu`. Service active; exactly one geth; both rootkey and authkey options were present
in the complete process arguments (the displayed `ps` line is width-truncated).

- Executable: `/mnt/data/zcu-mainnet/bin/geth`.
- SHA256: `92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd`.
- Identity: `Geth/v1.10.26-stable-a877cbb2/linux-amd64/go1.21.13`.
- Chain ID: `90031273`.
- Required wallet: `0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe`, activation height `1`.
- No `zcuUpgrade` configuration.
- `eth.syncing = false`.
- Head: block **73153**, hash
  `0x53d3a4bc615a1f8b869399e652ecdd56bed1da05803899d1510c1cc492787eb2`.
- No matching fatal/panic/critical journal lines in the requested 30-minute excerpt.

All three expected peers are outbound, with no pool peer:

```text
5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864 false 34.204.141.211:31347
50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b false 34.203.169.66:31347
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69 false 52.54.211.140:31347
```

The workspace independently queried `https://rpc.zerochill.com` for block **73153**.
The returned hash exactly matched the value above.

## Node2 missing post-restart records — 02:10:40 UTC

Service `zcu-mainnet-geth.service` active; one `zcu` geth process. Running executable
SHA256 exactly matched the original:
`50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77`.

Established port-31347 connections:

```text
10.7.16.154:32922  -> 10.7.3.195:31347
10.7.16.154:40064  -> 10.7.36.88:31347
100.51.160.163:28576 -> 10.7.16.154:31347
165.232.175.40:46514 -> 10.7.16.154:31347
```

These are node1, node3, pool and DigitalOcean, respectively. The process display was
width-truncated; the earlier Step 2 output retains the complete phase-specific args.

## Pool read-only peer check — 02:12:53 UTC

The single recorded `zcu` mining process at `/opt/zcu-mainnet/bin/geth` sees all three
AWS nodes, all outbound:

```text
5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864 false 34.204.141.211:31347
50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b false 34.203.169.66:31347
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69 false 52.54.211.140:31347
```

No mining, geth, Yiimp or stratum restart occurred.

## Decision conditions if approved

Before the actual restart, rerun fresh checks within 30 minutes and create verified
root-only backups of the original executable, wrapper and unit. The candidate wrapper
must differ only by removing `--zcu.rootkey <path>` and pass syntax/diff checks.
Restart only `zcu-geth.service`, retain the original binary/user/authkey, and require
the exact same three peer IDs back. Confirm a new common-height block/hash, unchanged
chain config, no fatal errors, and pool visibility of all three AWS nodes. Roll back
the wrapper and restart the same service on failed required health/peer checks; no
force-kill, chain-data operation, certificate deletion or other service restart.

Node1 remains third and separately gated on identification or Bobby-approved removal
of the `44.221.253.136` allowance. Phase 2 and public peering remain unauthorized.
