# ZCU Change B — commands as approved (pool excluded) — 10 Dec 2026

Auditor decision 03:09 UTC: Change B YES for the shared AWS group covering node1/node2/node3 and for node-zcu's
ufw; NO for the pool (its security group and its UDP line stay as they are). Bobby separately approved Change B
at 03:18 UTC. Execution still follows the auditor's order: collect and publish the four connection strings first,
then open the four public nodes and prove an outside fresh-node sync. Pools of evidence: shared group
sg-023174f10829988e9 holds 31347/tcp from five fleet IPs and 31347/udp group-self only; pool group
sg-07426d61dce37da5a holds 31347/tcp from the three AWS nodes only.

## 1. AWS CloudShell — open ZCU peering on the shared group only
```bash
bash <<'ZCU_CHANGE_B'
set -uo pipefail
G=sg-023174f10829988e9
aws ec2 authorize-security-group-ingress --group-id $G --ip-permissions \
  IpProtocol=tcp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}] \
  IpProtocol=udp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}] \
  && echo "opened 31347 tcp+udp to the world on $G" || { echo 'STOP: authorize failed'; exit 1; }
aws ec2 describe-security-groups --group-ids $G \
  --query 'SecurityGroups[].IpPermissions[].[IpProtocol,FromPort,ToPort,IpRanges[].CidrIp|join(`,`,@)]' --output text
echo '--- rpc.zerochill.com ---'
curl -s -m 10 -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' https://rpc.zerochill.com; echo
date -u; echo 'CHANGE B AWS DONE'
ZCU_CHANGE_B
```
Rollback: `aws ec2 revoke-security-group-ingress --group-id sg-023174f10829988e9 --ip-permissions IpProtocol=tcp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}] IpProtocol=udp,FromPort=31347,ToPort=31347,IpRanges=[{CidrIp=0.0.0.0/0}]`

## 2. node-zcu (DigitalOcean) — ufw
```bash
sudo bash <<'ZCU_CHANGE_B_DO'
sudo ufw allow 31347/tcp && sudo ufw allow 31347/udp
sudo ufw status numbered
echo 'CHANGE B DO DONE'
ZCU_CHANGE_B_DO
```
Rollback: `sudo ufw delete allow 31347/tcp ; sudo ufw delete allow 31347/udp`

## 3. Pool — deliberately untouched
No authorize on sg-07426d61dce37da5a, no ufw change on the pool host. It keeps 31347/tcp from the three AWS
nodes, discovery off, and its static links.

## 4. Published connection details
Collected at common block 73,653 and delivered in this project: `public/zcu/static-nodes.json` (exact four
enodes), `public/zcu/README.md` (certificate-free README), `public/zcu/mainnet-genesis.json`, and
`public/bootstrap-zcu-node.sh` (checksum-pinned reviewed release). No certificate flags, PEM files or
scan.zerochill.com appear in the public guide. The ZCU page links all four resources. GitHub publication is
blocked by expired repo access and organization OAuth restrictions; protected main was not changed.

## 5. Acceptance test (auditor gate)
Fresh node on the throwaway Ubuntu 24.04 host, release binary 5549e78a…, published static nodes, no certificate,
no operator help: must connect and reach the public tip. Plus peer counts hold on all five, heads advance and
match on node-zcu.honest.money and rpc.zerochill.com, and the pool mines a block.
