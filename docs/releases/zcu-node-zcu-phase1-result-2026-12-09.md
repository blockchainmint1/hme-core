# ZCU node-zcu — Phase 1 result (2026-12-09)

## Outcome

Bobby completed the auditor-approved **node-zcu.honest.money Phase 1 only** procedure.
The supplied Step 2 output reached its final pass marker without rollback. This does
not authorize node1, node3, pool, Phase 2, public peering or economics changes.

## Timeline and preparation

- Bobby approved the node-zcu-only maintenance window at **02:24 UTC**.
- Step 1: **02:25:08 UTC**; backup directory
  `/mnt/data/zcu-mainnet/phase1-backup-20261209T022509Z`.
- Pool check: **02:25:46 UTC**; all three expected AWS node IDs present.
- Step 2 restart: **02:26:19 UTC**.

Step 1 verified original binary/build, `zcu` process user, both certificate options,
legacy wallet/height with no `zcuUpgrade`, sync false, the exact three outbound AWS
peer IDs, and local/public agreement at block 73156. Root-only backups included the
binary, wrapper, actual unit and rendered unit with explicit hashes.

Original binary SHA256:
`92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd`.
Original wrapper SHA256:
`3c1eee816d0bb0e60089c13a1d612e6c376d265f2470219b81f602567af607fb`.
Candidate wrapper SHA256:
`af078d58e47fb971f1d575860d2589ee5ccc181ddf845dea2e5e18daa9597e1b`.

The wrapper diff removed only:

```text
--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem
```

The unit was not edited and no daemon-reload occurred.

## Post-restart evidence

The complete live process arguments retain the original executable and
`--zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem`, with no rootkey option.
The process runs as `zcu`; running executable SHA256 exactly matches the original
above. No service/binary/certificate/economics/firewall change beyond the one-option
wrapper edit was performed.

The same three peer IDs returned:

```text
5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864
50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69
```

Established outbound connections were shown to all three AWS addresses:

```text
165.232.175.40:42302 -> 34.203.169.66:31347
165.232.175.40:60574 -> 52.54.211.140:31347
165.232.175.40:58466 -> 34.204.141.211:31347
```

Step 2's service, original-running-hash, same-peer, stored-config and fatal/panic
checks passed. From baseline block 73156 it received block **73157**:

`0x6e760133c94ecc8fcc06e87bddf45334e19f91535860bc7693f0e70e21ed2ea2`.

The procedure itself compared this with `rpc.zerochill.com`; the workspace then
independently queried the public endpoint at the same height and obtained the exact
same hash. No rollback was reported.

## Next decision

Please review and specify node1's prerequisites. Node1 remains separately gated on
identifying or Bobby-approved removal of the `44.221.253.136` allowance and a
pre-flight showing no connection from that address. No further restart is approved.
This result uses operator-supplied output plus the independent public RPC comparison;
the workspace did not access or restart the server.

## Auditor acceptance (02:35 UTC, Dec 9 2026)

The auditor accepted node-zcu Phase 1 as complete: both public nodes held block 73,157 at the recorded hash (tip 73,159), with unchanged peer counts and clients. Two of five hosts are through Phase 1.

Node1 gates before any restart approval:
1. Identify 44.221.253.136 (Elastic IPs / instances). If not ours, remove both zcu-rpc-sg 31347 rules with Bobby's approval before restart; node1 must show no connection to it.
2. Peers read over IPC only; HTTP admin stays disabled.
3. Four expected peers (node2 outbound; node3, node-zcu, pool inbound) must return within 10 minutes.
4. rpc.zerochill.com must answer again with the same client and current tip within five minutes of the service becoming active.

## 44.221.253.136 lookup (02:42 UTC, Dec 9 2026)

Bobby checked Elastic IPs and instances: the address is not in the account (a released IP from the removed ZCU servers). Decision: remove both zcu-rpc-sg 31347 rules (TCP and UDP) for 44.221.253.136 before node1 Phase 1. Removal confirmation pending.

Confirmed 02:46 UTC: zcu-rpc-sg now has 4 inbound rules (22, 8080, 80, 443 from 0.0.0.0/0); both 44.221.253.136 31347 rules removed. Node1 31347 access comes only from the shared restricted ZCU group.
