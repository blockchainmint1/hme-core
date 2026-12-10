# ZCU explorer retirement runbook — scan.zerochill.com → mempool.zerochill.com

Prepared 2026-12-10 04:20 UTC, ordered to the auditor's 04:19 UTC instruction.

Owner authorization:
- Bobby confirmed at 04:18 UTC that none of his apps or websites reads scan.zerochill.com and explicitly
  approved retiring it. This completes the auditor's final dependency check; execution still follows the
  read-only preflight and the ordered steps below. No retirement step has run yet.

Evidence behind it:
- node3 access-log read 04:16 UTC: crawlers and router scanners only; the only API calls in two days
  were two requests from 98.162.81.29 beside the explorer's own JavaScript bundle (a browser load).
- 74.7.227.184 (1,703 requests on 9 Dec) fetched every block, transaction and address page plus
  every tab variant — a crawler following links, not an application. No API paths from it.
- 34.126.118.27, 35.247.149.73, 34.87.32.244: Google Cloud one-day bursts in late November, nothing
  since — scrapers, not apps.
- Neither the mempool host (32.195.14.151) nor the Lovable address appears in the logs at all.

Order (auditor's): stop and disable the BlockScout unit → serve a redirect from scan.zerochill.com
to mempool.zerochill.com in nginx for 30 days → then remove the Route 53 record. Postgres and
docker only after that. geth and its unit untouched throughout. Nothing here restarts geth.

Scope: node3 (ip-10-7-36-88 / 52.54.211.140) and the zerochill.com DNS zone only.

## Final outcome — owner-directed Lovable handoff at 04:26 UTC

Bobby chose to keep `scan.zerochill.com` connected to the separate Lovable ZCU mempool project rather
than roll DNS back to node3. This supersedes the original node3-hosted 30-day redirect and later DNS
deletion plan. Independent checks at 04:26 UTC confirmed over both IPv4 and IPv6: scan returns 301 to
`https://mempool.zerochill.com/`, and following it returns 200 from mempool.zerochill.com.

The old BlockScout service is inactive and disabled; its 04:19:59 backup is retained. Geth remained
running at block 73,670 with five peers in the 04:22 node3 readback. No geth, chain-data, PostgreSQL
or Docker shutdown occurred. Because public scan traffic now goes directly to Lovable, node3's nginx
redirect and its certificate renewal are no longer part of the visitor path. Keep scan's Lovable DNS
records and secondary-domain connection for as long as the redirect is wanted; do not run the former
DNS rollback or 30-day deletion commands.

## Step 1 — read-only preflight (no changes)

Paste on node3 as `ubuntu`. Reads only; changes nothing.

```bash
sudo bash -c 'echo "=== $(hostname) $(date -u)"; echo "-- service --"; systemctl is-active zcu-blockscout-mainnet; systemctl is-enabled zcu-blockscout-mainnet 2>&1; systemctl cat zcu-blockscout-mainnet 2>/dev/null | head -30; echo "-- docker --"; docker ps -a --format "{{.Names}} | {{.Status}} | {{.Image}}"; echo "-- postgres dbs --"; sudo -u postgres psql -tAc "select datname from pg_database order by 1"; echo "-- postgres clients --"; sudo -u postgres psql -tAc "select coalesce(datname,\"-\"), coalesce(application_name,\"-\"), count(*) from pg_stat_activity group by 1,2 order by 3 desc"; echo "-- nginx server names --"; grep -rn server_name /etc/nginx/sites-enabled/ 2>/dev/null; echo "-- nginx files --"; ls /etc/nginx/sites-enabled/ 2>/dev/null; echo "-- listeners --"; ss -ltnp | head -20; echo "-- disk --"; df -h / 2>/dev/null | tail -2; echo "-- geth --"; pgrep -x geth >/dev/null && echo "geth running" || echo "geth NOT running"'
```

Gate: the output names exactly what to stop, confirms geth is running, and shows which nginx file
holds the `scan.zerochill.com` server block and whether its `server_name` is explicit.

### Step 1 result — 04:19:09 UTC

- `zcu-blockscout-mainnet.service` was active and enabled; its unit runs only the BlockScout scanner.
- Geth was running with its RPC ports on loopback and P2P on 31347; no geth change is authorized.
- Docker had only an old exited `hello-world` container. PostgreSQL held the BlockScout database.
- Nginx listened on 80/443. Enabled entries were `default` and `zcu-scan-mainnet`.
- The recursive grep did not follow the enabled-site symlinks, so their contents still need a direct
  read before choosing the redirect edit. The optional PostgreSQL-client query used double quotes
  incorrectly and returned a read-only SQL error; it did not affect any service.

The owner-approved stop/backup proceeded at 04:19:59 UTC. Backup:
`/root/explorer-retire-20261210T041959Z`. The service reported `inactive`, its enabled symlink was
removed, and geth remained running. Direct reads showed an explicit `scan.zerochill.com` site with
separate HTTP and HTTPS blocks and its own Let's Encrypt certificate; the default site was separate.

## Step 2 — stop the explorer (owner go-ahead required)

2a. Backup the service definition, nginx config and container list first (nothing touched):

```bash
sudo bash -c 'D=/root/explorer-retire-$(date -u +%Y%m%dT%H%M%SZ); mkdir -p "$D"; systemctl cat zcu-blockscout-mainnet > "$D/unit.txt" 2>&1; systemctl is-enabled zcu-blockscout-mainnet > "$D/enabled.txt" 2>&1; cp -a /etc/nginx/sites-enabled "$D/sites-enabled" 2>/dev/null; docker ps -a > "$D/docker-before.txt" 2>/dev/null; echo "BACKUP $D"'
```

2b. Stop and disable only the explorer service. Data, images and containers stay in place:

```bash
sudo systemctl stop zcu-blockscout-mainnet && sudo systemctl disable zcu-blockscout-mainnet && echo "STOPPED+DISABLED"
```

2c. Confirm the validator is untouched and still following the chain:

```bash
sudo bash -c 'pgrep -x geth >/dev/null && echo "geth running" || echo "geth NOT running"; I=$(ls /mnt/data/*/geth-datadir/geth.ipc /opt/zcu-mainnet/geth-datadir/geth.ipc 2>/dev/null | head -1); G=$(readlink -f /proc/$(pgrep -x geth | head -1)/exe); "$G" attach --exec "JSON.stringify({head:eth.blockNumber,hash:eth.getBlock(eth.blockNumber).hash,peers:admin.peers.length})" "$I"'
```

Gate: geth running, head advancing and matching the public endpoints, peer count unchanged.

## Step 3 — redirect scan.zerochill.com to the mempool explorer (30 days)

Replace only `/etc/nginx/sites-available/zcu-scan-mainnet`; its enabled symlink remains in place.
The complete known config below preserves the existing certificate and redirects both HTTP and HTTPS.
If `nginx -t` fails, the original file is restored and nginx is not reloaded.

```bash
sudo bash -c 'set -e
F=/etc/nginx/sites-available/zcu-scan-mainnet
B=$F.pre-redirect-20261210T0420Z.bak
cp -a "$F" "$B"
cat > "$F" <<"NGINX"
# Temporary explorer retirement redirect; keep for 30 days from 2026-12-10.
server {
    listen 80;
    listen [::]:80;
    server_name scan.zerochill.com;
    return 301 https://mempool.zerochill.com$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name scan.zerochill.com;

    ssl_certificate     /etc/letsencrypt/live/scan.zerochill.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/scan.zerochill.com/privkey.pem;

    return 301 https://mempool.zerochill.com$request_uri;
}
NGINX
if nginx -t; then
    systemctl reload nginx
    echo "REDIRECT LIVE; backup $B"
else
    cp -a "$B" "$F"
    nginx -t
    echo "CONFIG FAILED; ORIGINAL RESTORED"
    exit 1
fi'
```

Gate: `nginx -t` passes before the reload, and both local and public checks return 301 to mempool:

```bash
curl -sS -o /dev/null -w 'local scan %{http_code} -> %{redirect_url}\n' --resolve scan.zerochill.com:443:127.0.0.1 'https://scan.zerochill.com/block/73669?tab=transactions'
curl -sS -o /dev/null -w 'public scan %{http_code} -> %{redirect_url}\n' 'https://scan.zerochill.com/'
```

The local check should preserve `/block/73669?tab=transactions` in the redirect target.

## Step 4 — outside verification

```bash
curl -sI -o /dev/null -w "scan %{http_code} -> %{redirect_url}\n" https://scan.zerochill.com/
curl -s -o /dev/null -w "mempool http %{http_code}\n" https://mempool.zerochill.com
```

Gate: scan answers 301 to mempool.zerochill.com, mempool answers normally, and the auditor confirms
from outside that node3 still serves the chain.

### DNS handoff at 04:25–04:26 UTC — retained by owner choice

After the nginx redirect was installed, Bobby connected `scan.zerochill.com` to the separate Lovable
ZCU mempool project. Public DNS changed to A `185.41.148.143` and AAAA `2a07:8240::143`. An initial
TLS handshake failure was visible during setup; by 04:26 both address families returned the expected
301 to the mempool root, and the destination returned 200. Bobby explicitly chose this direct handoff
and cancelled the proposed DNS rollback.

The earlier external check at 04:23 UTC saw nginx return 301 while node3 still received the traffic;
the node3-local curl checks returned 502. Those local results are now historical and do not affect the
Lovable visitor path. The auditor's certificate-renewal concern applied to the superseded node3-hosted
redirect; Lovable now handles the public scan certificate and redirect.

## Step 5 — retain the Lovable DNS records while the redirect is wanted

Do not delete scan's Route 53 records after 30 days under the superseded plan. Keep the current A and
AAAA records and the scan secondary-domain connection in the ZCU mempool project so the old address
continues reaching mempool.zerochill.com. Removing the hostname entirely would be a separate later
owner decision, not part of this retirement.

## Step 6 — optional later PostgreSQL and Docker trim (separate approval)

This was not part of the completed explorer retirement. Only after a fresh dependency check shows
PostgreSQL and Docker serving nothing else may they be stopped and disabled to free memory on node3.
Geth stays running either way.

## Rollback

```bash
sudo systemctl enable --now zcu-blockscout-mainnet
sudo cp -a /etc/nginx/sites-available/zcu-scan-mainnet.pre-redirect-20261210T0420Z.bak /etc/nginx/sites-available/zcu-scan-mainnet && sudo nginx -t && sudo systemctl reload nginx
```

Restore the file from the Step 2a backup directory if it was replaced. Rolling back the final Lovable
handoff would additionally require Bobby to restore scan's A record to node3 `52.54.211.140`, remove
the Lovable AAAA record, and disconnect scan from the ZCU mempool project. No rollback was requested
or performed. No explorer data was deleted, so the old service can be restored if ever needed.
