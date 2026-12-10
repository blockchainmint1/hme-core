# ZCU public opening — firewall change approval request
Prepared 03:02 UTC, 10 Dec 2026. Read-only evidence: host inventory 02:54 UTC (all five hosts) and AWS security-group dump 03:00 UTC. Nothing has changed yet.

## Evidence
- Nothing listens on 8080 on any of the five hosts (`ss`), yet 8080 is open to 0.0.0.0/0 in zcu-validator-node-sg (node2), zcu-rpc-sg (node1), zcu-node-server-default-sg (node3).
- SSH 22 is open to 0.0.0.0/0 in those same three groups. Every AWS login in `last` came from 18.206.107.27–29, inside 18.206.107.24/29 = EC2_INSTANCE_CONNECT us-east-1 (checked against ip-ranges.amazonaws.com 02:58 UTC). node3 had a live unknown session attempt from 36.108.168.47 on 22.
- Public RPC is served on 443 (nginx on node1, caddy on node-zcu); 80/443 untouched.
- zcu-node-mainnet-sg (shared by node1/2/3): 31347/tcp from the five fleet IPs, 31347/udp and RPC 8747/8748/8751 from the group itself only. RPC ports stay internal.
- txc-yiimp-mining-sg (pool): 31347/tcp from the three AWS nodes only; no UDP. Host ufw already allows 31347/tcp from anywhere but not udp.
- node-zcu (DO) ufw: 31347 tcp+udp from four fleet IPs only.
- node3 epmd 4369 listens on all interfaces but is not in any security group, so it is not reachable from outside. No change proposed tonight; listed for BlockScout retirement.
- IPv4 only (owner preference); no IPv6 rules added.

## Change A — close side doors (node1, node2, node3; no service listens, no restart)
For each of sg-0b1ae1ecdb23a809b, sg-04ba6dd5ec810d1eb, sg-050df363db5c93811:
```
aws ec2 revoke-security-group-ingress --group-id $G --protocol tcp --port 8080 --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id $G --protocol tcp --port 22 --cidr 18.206.107.24/29
aws ec2 revoke-security-group-ingress --group-id $G --protocol tcp --port 22 --cidr 0.0.0.0/0
```
Authorize before revoke, so Instance Connect never loses access. Gate: a fresh Instance Connect login to each host succeeds; rpc.zerochill.com answers eth_blockNumber.
Rollback: re-authorize 22 and 8080 from 0.0.0.0/0.

## Change B — open ZCU peering to the world (no restart)
```
aws ec2 authorize-security-group-ingress --group-id sg-023174f10829988e9 --ip-permissions IpProtocol=tcp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}] IpProtocol=udp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}]
aws ec2 authorize-security-group-ingress --group-id sg-07426d61dce37da5a --ip-permissions IpProtocol=tcp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}] IpProtocol=udp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}]
# pool host:     ufw allow 31347/udp
# node-zcu host: ufw allow 31347/tcp ; ufw allow 31347/udp
```
Existing per-IP rules are left in place (harmless, and make rollback a pure revoke).
Gates: all five hosts keep their peer counts; heads advance and match on node-zcu.honest.money and rpc.zerochill.com; pool mines a block; an outside test machine reaches TCP 31347 on each host.
Rollback: revoke exactly the rules added above (`ufw delete allow ...`).

## Not included tonight
- Turning discovery on for the pool (needs a launcher change and restart) — separate request.
- ZCU money changes — separate audit and start block.
- scan.zerochill.com retirement — owner-side notice first.

## Questions for the auditor
1. Approve Change A as written?
2. Approve Change B as written, after A passes?
