# ZCU node3 unrecognized root key + enode collection — 10 Dec 2026

Owner answer 03:12 UTC on the root key "zcu-main" (RSA 2048 SHA256:/G0+7jD6i2HOqKkBRYVmTkkvv4qw4TPLtKygP6d2Eds,
file dated 2026-05-26): **not recognized**. Action taken: neutralize on node3 — root-only timestamped backup of
authorized_keys, then remove exactly that one line, then show what remains. No lockout risk: logins run through
EC2 Instance Connect (temporary pushed keys) and 22/tcp is limited to 18.206.107.24/29.

Read-only sweep of authorized_keys on node1, node2, node-zcu and the pool follows the same request, to find
whether the same unrecognized key exists elsewhere.

Enode collection (read-only, over IPC so the admin module is available even though it left the HTTP API):
`admin.nodeInfo.enode` and `eth.blockNumber` on node2, node1, node3 and node-zcu. These four become the
published static-nodes list the auditor requires before Change B opens 31347 to the world, with no certificate
flags, no PEM files and no scan.zerochill.com.
