# ZCU explorer retirement runbook — scan.zerochill.com → mempool.zerochill.com

Prepared 2026-12-10 04:20 UTC. Owner confirmed at 04:18 UTC that every app has moved to the ZCU
mempool explorer, and the node3 access-log read (04:16 UTC) found no automated dependent. This
retires the old BlockScout explorer on node3.

Scope: node3 (ip-10-7-36-88 / 52.54.211.140) and the zerochill.com DNS zone only.
Never touched: node3's geth (validator, port 31347), the other four ZCU hosts, the pool, stratum,
and the mempool explorer host.

## What is on node3 (from the 03:53 UTC read)

- `zcu-blockscout-mainnet.service` — the old explorer
- `docker`, `postgresql@16-main`, `nginx` (public 80/443)
- geth on 31347 — the validator, must keep running

## Step 1 — read-only preflight (no changes)

Paste on node3 as `ubuntu`. Reads only; changes nothing.

```bash
sudo bash -c 'echo "=== $(hostname) $(date -u)"; echo "-- service --"; systemctl is-active zcu-blockscout-mainnet; systemctl is-enabled zcu-blockscout-mainnet 2>&1; systemctl cat zcu-blockscout-mainnet 2>/dev/null | head -30; echo "-- docker --"; docker ps -a --format "{{.Names}} | {{.Status}} | {{.Image}}"; echo "-- postgres dbs --"; sudo -u postgres psql -tAc "select datname from pg_database order by 1"; echo "-- postgres clients --"; sudo -u postgres psql -tAc "select coalesce(datname,\"-\"), coalesce(application_name,\"-\"), count(*) from pg_stat_activity group by 1,2 order by 3 desc"; echo "-- nginx server names --"; grep -rh server_name /etc/nginx/sites-enabled/ 2>/dev/null; echo "-- nginx files --"; ls /etc/nginx/sites-enabled/ 2>/dev/null; echo "-- listeners --"; ss -ltnp | head -20; echo "-- disk --"; df -h / 2>/dev/null | tail -2; echo "-- geth --"; pgrep -x geth >/dev/null && echo "geth running" || echo "geth NOT running"'
```

Gate: the output names exactly what to stop, confirms geth is running, and shows whether postgres
or nginx serve anything besides the old explorer.

## Step 2 — stop the explorer (owner + auditor approval required)

2a. Backup the service definition, nginx config and container list first (no service touched):

```bash
sudo bash -c 'D=/root/explorer-retire-$(date -u +%Y%m%dT%H%M%SZ); mkdir -p "$D"; systemctl cat zcu-blockscout-mainnet > "$D/unit.txt" 2>&1; systemctl is-enabled zcu-blockscout-mainnet > "$D/enabled.txt" 2>&1; cp -a /etc/nginx/sites-enabled "$D/sites-enabled" 2>/dev/null; docker ps -a > "$D/docker-before.txt" 2>/dev/null; echo "BACKUP $D"'
```

2b. Stop and disable only the explorer service. Data, images and containers are left in place:

```bash
sudo systemctl stop zcu-blockscout-mainnet && sudo systemctl disable zcu-blockscout-mainnet && echo "STOPPED+DISABLED"
```

2c. Confirm the validator is untouched and still following the chain:

```bash
sudo bash -c 'pgrep -x geth >/dev/null && echo "geth running" || echo "geth NOT running"; I=$(ls /mnt/data/*/geth-datadir/geth.ipc /opt/zcu-mainnet/geth-datadir/geth.ipc 2>/dev/null | head -1); G=$(readlink -f /proc/$(pgrep -x geth | head -1)/exe); "$G" attach --exec "JSON.stringify({head:eth.blockNumber,hash:eth.getBlock(eth.blockNumber).hash,peers:admin.peers.length})" "$I"'
```

Gate: geth running, head advancing and matching the public endpoints, peer count unchanged.

## Step 3 — remove the DNS record (owner action, auditor endorsed as an owner change)

Route 53, zone `Z0144331167IWN83161V`. Same pattern as the `ws-testnet` deletion at 04:12 UTC.

```bash
Z=Z0144331167IWN83161V; R=$(aws route53 list-resource-record-sets --hosted-zone-id $Z --query "ResourceRecordSets[?Name=='scan.zerochill.com.']|[0]"); echo "$R"; aws route53 change-resource-record-sets --hosted-zone-id $Z --change-batch "{\"Changes\":[{\"Action\":\"DELETE\",\"ResourceRecordSet\":$R}]}" && echo "SCAN DELETED"
```

## Step 4 — outside verification

```bash
for h in scan.zerochill.com mempool.zerochill.com; do printf "%s -> " "$h"; getent hosts "$h" || echo "(no address)"; done
curl -s -o /dev/null -w "mempool http %{http_code}\n" https://mempool.zerochill.com
```

Gate: `scan.zerochill.com` no longer resolves, `mempool.zerochill.com` still answers.

## Step 5 — optional trim (separate approval, only after Step 4 passes)

If the Step 1 read shows postgres and nginx serving nothing else, they can be stopped and disabled
the same way to free memory on node3. geth stays running either way.

## Rollback

```bash
sudo systemctl enable --now zcu-blockscout-mainnet
```

Restore any nginx file changed from the Step 2a backup directory, and re-add the `scan` A record
(52.54.211.140, TTL 300) in Route 53. Nothing was deleted, so the explorer comes back as it was.
