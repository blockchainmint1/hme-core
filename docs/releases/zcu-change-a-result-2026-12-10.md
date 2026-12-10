# ZCU Change A result + node3 login audit — 10 Dec 2026

## Change A (CloudShell, 03:11:32 UTC)
For sg-0b1ae1ecdb23a809b (node2), sg-04ba6dd5ec810d1eb (node1), sg-050df363db5c93811 (node3): 22/tcp from 18.206.107.24/29 added first, then 22 and 8080 from 0.0.0.0/0 revoked. Each group now holds exactly: 80 0.0.0.0/0, 443 0.0.0.0/0, 22 18.206.107.24/29.
rpc.zerochill.com eth_blockNumber after change: 0x11fb0 = 73,648.
Fresh Instance Connect login to all three hosts: CONFIRMED by owner at 03:12 UTC — all three worked. Change A gate met; Change A closed.

## node3 login audit (03:10:39 UTC, read-only)
- Accepted logins, 30 days: 8, all from 18.206.107.27/28/29 (Instance Connect). Accepted logins from anywhere else: none.
- Failed attempts: 3,673 lines; top sources 77.22.70.198 (263), 36.108.168.47 (207), others ≤25. Internet scanning, none succeeded. Now blocked at the security group.
- authorized_keys: root has one RSA key "zcu-main" (SHA256:/G0+7jD6i2HOqKkBRYVmTkkvv4qw4TPLtKygP6d2Eds, file dated 2026-05-26); ubuntu's file is empty (Instance Connect pushes temporary keys).
- Login-shell users: root, ubuntu, postgres (BlockScout database), sync.
Conclusion: no incident. Owner answer 03:12 UTC: does NOT recognize the "zcu-main" key. Action: neutralize it — copy to a root-only timestamped backup, delete the line from /root/.ssh/authorized_keys, then re-check accepted logins stay Instance Connect only. Not a lockout risk: logins run through Instance Connect, which pushes temporary keys, and port 22 is now limited to 18.206.107.24/29.
