# ZCU node3 unrecognized root key + enode collection — 10 Dec 2026

Owner answer 03:12 UTC on the root key "zcu-main" (RSA 2048 SHA256:/G0+7jD6i2HOqKkBRYVmTkkvv4qw4TPLtKygP6d2Eds,
file dated 2026-05-26): **not recognized**. Action taken: neutralize on node3 — root-only timestamped backup of
authorized_keys, then remove exactly that one line, then show what remains. No lockout risk: logins run through
EC2 Instance Connect (temporary pushed keys) and 22/tcp is limited to 18.206.107.24/29.

## Owner results, 03:13–03:17 UTC

- **node3:** the exact unrecognized fingerprint was removed. `/root/.ssh/authorized_keys` is empty; the original
  554-byte file remains in root-only backup `/root/.ssh/authorized_keys.pre-zcu-main-20261210T031325Z`.
  Fresh EC2 Instance Connect access had already been verified, so no login method was lost.
- **node1 and node2:** the same unrecognized RSA `zcu-main` fingerprint was removed at 03:19 UTC. Root
  authorized_keys is empty on both. Root-only backups are
  `/root/.ssh/authorized_keys.pre-zcu-main-20261210T031953Z` on node1 and
  `/root/.ssh/authorized_keys.pre-zcu-main-20261210T031949Z` on node2. Their ubuntu files are empty because
  Instance Connect supplies temporary keys.
- **node-zcu:** the unrecognized RSA key is absent. One different ED25519 key remains, named
  `bobby@Bobbys-MacBook-Air.local` (SHA256:gWqQmIkWEWdTudGE60gNgVorXnE3JMJ7zFYHdvFuPGA). Bobby explicitly
  recognized it at 03:18 UTC and chose to keep it; it remains the only saved login key on this host.
- **pool:** root and ubuntu authorized_keys files contain no usable saved keys. Nothing was changed.

The key sweep was read-only except for the separately requested node3 removal. No service, firewall or chain
configuration changed.

Enode collection (read-only, over IPC so the admin module is available even though it left the HTTP API):
`admin.nodeInfo.enode` and `eth.blockNumber` on node2, node1, node3 and node-zcu. These four become the
published static-nodes list the auditor requires before Change B opens 31347 to the world, with no certificate
flags, no PEM files and no scan.zerochill.com.

The first node1 attempt at 03:20:34 UTC used `attach "ipc:$S" --exec ...` and was rejected as `too many
arguments`; it changed nothing. Use the same option order already proven throughout the Phase 2 runbooks:
`/opt/zcu-phase2/geth attach --exec 'admin.nodeInfo.enode' "$S"` and likewise for `eth.blockNumber`.
