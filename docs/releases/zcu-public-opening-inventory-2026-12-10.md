# ZCU public opening — read-only inventory (2026-12-10)

Purpose: before any firewall, SSH or 8080 change, record on each host what listens publicly and who is using it.
Nothing changes. Run on node2, node1, node3 (as ubuntu) and node-zcu, pool (as root).

```bash
sudo bash <<'ZCU_OPEN_INV'
set -uo pipefail
echo "=== $(hostname) $(date -u) ==="
echo '--- listening TCP/UDP (non-loopback) ---'
ss -H -tulpn | awk '$5 !~ /^(127\.|\[::1\])/' | awk '{print $1, $5, $7}' | sort -u | cut -c1-140
echo '--- who is connected now on 22 / 8080 / 80 / 443 / 31347 (remote address counts) ---'
for p in 22 8080 80 443 31347; do printf '%s: ' $p; ss -Htn state established "( sport = :$p )" | awk '{print $4}' | sed -E 's/:[0-9]+$//' | sort | uniq -c | sort -rn | head -8 | tr '\n' ';'; echo; done
echo '--- what serves 8080 ---'
ss -Htlpn '( sport = :8080 )' | cut -c1-200
grep -rlsE '8080' /etc/nginx /etc/caddy /etc/haproxy 2>/dev/null | head
command -v docker >/dev/null && docker ps --format '{{.Names}} {{.Image}} {{.Ports}}' 2>/dev/null | cut -c1-160
echo '--- 8080 requests in the last hour (nginx access logs, by client) ---'
for f in /var/log/nginx/*access*.log; do [ -f "$f" ] && awk -v d="$(date -u -d '-1 hour' '+%d/%b/%Y:%H')" 'index($4,d) || 1' "$f" | tail -n 2000 | awk '{print $1}' | sort | uniq -c | sort -rn | head -5 | sed "s#^#$f #"; done 2>/dev/null
echo '--- local firewall ---'
ufw status 2>/dev/null | head -20; nft list ruleset 2>/dev/null | grep -cE 'dport' | sed 's/^/nft dport rules: /'
echo '--- ssh: recent logins (last 10) ---'
last -n 10 -i 2>/dev/null | head -10
echo "=== INVENTORY DONE $(hostname) — nothing changed ==="
ZCU_OPEN_INV
```
