# ZCU current preflight evidence — 2026-12-06

**Read-only collection; no restart or firewall change.** The auditor's 21:51 UTC
review accepts rev4 preparation but requires fresh evidence before giving a yes/no
for node2's first restart. This workspace cannot execute these checks on the live
hosts: no server, AWS or DigitalOcean connection is available. No live results
are asserted below.

## 1. Node2 refresh

Run the unchanged auditor-reviewed `Read-only refresh` block in
`zcu-node2-phase1-preparation-2026-12-06.md` on node2 and save its entire output.
The complete block is also included in the downloadable handoff below.

Required output:
- Binary SHA256 `50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77`, build `0060dcca`, exactly one geth process.
- Both `--zcu.rootkey` and `--zcu.authkey` in the live arguments.
- Stored legacy wallet `0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe`, activation height 1, no zcuUpgrade fields.
- `eth_syncing` false and head within two blocks of rpc.zerochill.com.
- Four original peer identities: node1, node3, node-zcu and pool; pool connection inbound from `100.51.160.163`.

For a close-in-time comparison, run this read-only query from node2 immediately
after the refresh and retain the timestamp and full response. If the endpoint
fails, report the failure; do not alter RPC exposure to make it work.

```bash
date -u
curl --fail --max-time 15 -sS -H 'Content-Type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_getBlockByNumber","params":["latest",false]}' \
  https://rpc.zerochill.com
printf '\n'
```

Peer names/counts alone do not establish identities: compare peer IDs and
connection endpoints against the retained baseline. A block-height gap is not
proof of equal-chain consensus; common-height/hash checks in rev4 still apply.

## 2. AWS current attachments and rules

In AWS **US East (N. Virginia)**, for each host below open its instance →
Networking → network interfaces. Record every interface and every attached
security group, not only the group edited earlier.

| Host | Previously inventoried public / private addresses |
|---|---|
| node1 | 34.203.169.66 / 10.7.3.195 |
| node2 | 34.204.141.211 / 10.7.16.154 |
| node3 | 52.54.211.140 / 10.7.36.88 |
| pool | 100.51.160.163 / 172.31.83.232 |

These addresses identify the prior inventory, not a fresh AWS lookup. Verify
the instance identity rather than selecting a similarly named server.

For **every attached group**, capture full inbound and outbound rules (screenshots
or JSON export), including protocol, port range, IPv4/IPv6 source or destination,
referenced groups, group ID and UTC collection time. Include all-protocol and
port-range rules covering 31347: a broad rule can override a narrow allowance.
AWS attached groups are additive; a restricted group does not cancel a worldwide
allow rule in another attached group. Retain referenced-group membership evidence
when a group source is used. Record applicable subnet network ACL rules too.

Do not change rules during collection. If worldwide ingress covers TCP or UDP
31347 (`0.0.0.0/0`, `::/0`, or an equivalent broad rule), flag it and wait.

## 3. DigitalOcean current rules

For `node-zcu.honest.money` (previously `165.232.175.40`), capture the droplet's
current identity and all attached Cloud Firewalls. Export or screenshot their
complete inbound/outbound rules and droplet attachments, including TCP/UDP 31347,
all-port/all-protocol allowances, IPv4/IPv6 sources and tag-based attachments.
Record UTC time. If no Cloud Firewall is attached, explicitly record that fact;
do not treat absence as restriction. Local UFW output is also required.

## 4. Host rules on all five machines

Run this independently on node1, node2, node3, pool and DigitalOcean. Commands
only list rules; they do not enable, disable, flush or reload any firewall.
Capture failures or unavailable commands rather than assuming an empty ruleset.

```bash
bash <<'FIREWALL'
printf '\n=== Host and UTC time ===\n'
hostname; date -u
printf '\n=== UFW status and configured rules ===\n'
if command -v ufw >/dev/null 2>&1; then
  sudo ufw status verbose
  sudo ufw show added
else
  printf 'UFW not installed\n'
fi
printf '\n=== nftables complete active rules ===\n'
if command -v nft >/dev/null 2>&1; then
  sudo nft list ruleset
else
  printf 'nft unavailable\n'
fi
printf '\n=== IPv4 iptables complete rules ===\n'
if command -v iptables-save >/dev/null 2>&1; then
  sudo iptables-save
else
  printf 'iptables-save unavailable\n'
fi
printf '\n=== IPv6 iptables complete rules ===\n'
if command -v ip6tables-save >/dev/null 2>&1; then
  sudo ip6tables-save
else
  printf 'ip6tables-save unavailable\n'
fi
printf '\n=== TCP/UDP 31347 listeners ===\n'
sudo ss -lntup '( sport = :31347 )'
FIREWALL
```

Report permissive host rules even when AWS blocks outside traffic; keep all
layers visible so the auditor can judge actual exposure. Do not report a PASS
from just one layer or missing command output.

## 5. Submit as one evidence set

Send the node2 refresh, close-in-time RPC head comparison, four AWS host attachment
and rule records, DigitalOcean attachments/rules, and all five host firewall outputs
together. Include timestamps and missing/failed checks. Do not include private keys,
certificate contents, passwords, access tokens or cloud credentials.

The auditor gives yes/no for the first restart only after reviewing this set.
Until then: no launcher edit, binary install, systemd reload, restart, certificate
deletion, firewall change, `geth init`, mining change or economics activation.