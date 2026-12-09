# ZCU node2 — Phase 1 result, 2026-12-09 UTC

## Outcome and scope

Bobby ran the node2-only Phase 1 procedure under the recorded auditor approval.
The returned output demonstrates restart, restoration of the same four peer IDs,
and receipt of a new block matching the public chain. This is **not** completion
of certificate removal across the network or authorization for the next host.

## Evidence

- Host: `ip-10-7-16-154`; service: `zcu-mainnet-geth.service`.
- Successful Step 1: **01:44:14 UTC**; restart began **01:46:10 UTC**.
- Backup directory: `/mnt/data/zcu-mainnet/phase1-backup-20261209T014414Z`.
- Original backup binary SHA256:
  `50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77`.
- Launcher diff removes only
  `--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem`.
- Returned live process retains
  `--zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem` and the original
  executable path. No certificate files were deleted by the procedure.
- Step 1 config: chain ID `90031273`; legacy wallet
  `0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe`, activation height `1`,
  no `zcuUpgrade` fields.
- Step 2 reached its final line without reported rollback; its service,
  single-process, config-equality and fatal-log gates passed according to the
  supplied command output. No fresh post-restart binary hash or separate
  post-restart sync/connection-direction output was supplied.

Same four restored peer IDs:

```text
50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69
c4cac9c1a0d5886dd4551ee836e328b3ad473fcad156da439d46a05c46f2a9ca
f2ed0e85ab58973f341d4e455c3e8948bf1bb30201076b6dc6a1f20f54f3be7c
```

Baseline block **73145**:
`0xc289d046baf8e88caeb96f74ab073fb43d375f0cbb052c6d0ff4f89014a5cd2c`.

After restart, block **73146**:
`0x0e90bd538cbd0a92d806b5b3566e50fc1058609bbb4edbf7ee42d8560780e885`.

At **01:54:02 UTC**, this workspace independently queried
`https://rpc.zerochill.com` using `eth_getBlockByNumber` with `0x11dba`
(73146). The returned height and hash exactly matched node2's output.
The repeated Step 2 text Bobby pasted has the same start time and result;
it is not evidence of a second restart.

## Auditor decision at 02:06 UTC

The auditor accepted node2 Phase 1 as complete after independently matching both
public nodes at blocks 73145 and 73146, with common tip 73151 and unchanged peer
counts/client strings. Two non-blocking records remain: the running executable's
post-restart hash and established port-31347 connections. The next host approved
for **refresh preparation only** is node-zcu.honest.money; its actual restart still
requires the auditor's yes/no. Its original auditor instruction said to reload an edited unit and retain a root user,
but the live unit displayed at 02:13 UTC instead uses `User=zcu`, `Group=zcu` and
`/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh`. The auditor must acknowledge this
correction; the expected Phase 1 edit is now wrapper-only with no daemon-reload.
It must restore three outbound AWS peers, not the pool. Its original binary baseline is SHA256
`92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd`, build `a877cbb2`.
Read-only collection instructions are in
`zcu-node-zcu-phase1-refresh-2026-12-09.md`.

Bobby's approval covered node2 only. Other restarts, Phase 2, public P2P opening,
binary swaps, certificate deletion and economics changes remain unauthorized. The
original certificate files and client-certificate option remain for staged
migration/rollback. No site publication is requested.

Runbook correction source commit: `2e59e43` (five local regressions passed).
This result uses operator-supplied output plus the independent public RPC check;
the workspace did not access the server or execute its restart.