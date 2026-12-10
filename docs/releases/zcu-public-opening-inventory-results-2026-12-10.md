# ZCU public opening — inventory results (02:54 UTC, 10 Dec 2026)

Read-only; nothing changed on any host.

| Host | 8080 listener | Public RPC | SSH logins seen | Local firewall | Other |
|---|---|---|---|---|---|
| node2 ip-10-7-16-154 | none | none | 18.206.107.27-29 only | inactive | 4 ZCU peers |
| node1 ip-10-7-3-195 | none | nginx 80/443 (rpc.zerochill.com, active outside users) | 18.206.107.27-29 only | inactive | 3 ZCU peers |
| node3 ip-10-7-36-88 | none | nginx 80/443 | 18.206.107.27-29; live session from 36.108.168.47 on 22 | inactive | epmd 4369 open on all interfaces (Erlang, BlockScout leftover) |
| node-zcu (DO) | none | caddy 80/443 | 198.211.111.194, 162.243.188.66, 162.243.190.66 | ufw active; 31347 limited to 4 IPs | — |
| pool ip-172-31-83-232 | none | nginx (pool sites) | 18.206.107.27-29 only | ufw: 22/80/443/3433/31347tcp from anywhere | other coin daemons untouched |

Findings
- Nothing listens on 8080 anywhere: closing 8080 is a security-group rule removal only and cannot affect a service.
- Public ZCU RPC is served on 443 by nginx/caddy; 443 stays open.
- AWS SSH users come only from 18.206.107.24/29 (believed to be the us-east-1 EC2 Instance Connect range — to verify against AWS published ranges before restricting).
- node3 port 4369 (epmd) is an unneeded exposure to close.
- Security-group contents still needed (CloudShell read-only dump).
