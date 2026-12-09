# ZCU Phase 2 — five-host read-only refresh (2026-12-09)

Read-only; changes nothing and authorizes no swap. Satisfies Phase 2 entry condition 1.
Same block on every host (node2, node-zcu, node1, node3, pool), as a sudo-capable user.

```bash
bash <<'P2_REFRESH'
set -uo pipefail
date -u; echo "host $(hostname) ips $(hostname -I)"
mapfile -t P < <(pgrep -x geth)
[ "${#P[@]}" = 1 ] || { echo "STOP: expected one geth, found ${#P[@]}"; exit 1; }
PID=${P[0]}; PU=$(ps -p "$PID" -o user= | xargs)
UNIT=$(systemctl status "$PID" --no-pager 2>/dev/null | head -1 | awk '{print $2}')
echo "unit $UNIT $(systemctl is-active "$UNIT") user $PU"
B=$(sudo readlink -f "/proc/$PID/exe"); HS=$(sudo sha256sum "/proc/$PID/exe" | awk '{print $1}')
echo "binary $B $HS"
case "$HS" in 50e5f657d0a081cb*|3b90e83aa2580ff7*|92e2c7cd941485ff*) echo 'binary = Phase 1 original';; *) echo 'STOP: unexpected binary';; esac
A=$(sudo tr '\0' ' ' < "/proc/$PID/cmdline")
case "$A" in *--zcu.rootkey*) echo 'STOP: rootkey present';; *) echo 'rootkey absent OK';; esac
case "$A" in *--zcu.authkey*) echo 'authkey present OK';; *) echo 'STOP: authkey missing';; esac
echo "=== process args ==="; printf '%s\n' "$A" | cut -c1-900
D=$(printf '%s\n' "$A" | grep -oE -- '--datadir[= ][^ ]+' | sed -E 's/--datadir[= ]//')
G(){ sudo -u "$PU" "$B" attach --exec "$1" "$D/geth.ipc" 2>/dev/null; }
echo "build $(G 'admin.nodeInfo.name')"
echo "config $(G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)')"
echo "syncing $(G 'eth.syncing') head $(G 'eth.blockNumber+" "+eth.getBlock("latest").hash')"
echo "=== peers: id inbound remote ==="
G 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join(" ")' | tr -d '"' | tr ' ' '\n' | paste -d' ' - - -
echo "=== fatal last 60 min (empty is good) ==="
sudo journalctl -u "$UNIT" --since '-60 min' --no-pager | grep -iE 'fatal|panic|crit' || true
echo "P2 REFRESH COMPLETE $(hostname) — no changes made"
P2_REFRESH
```

Expected on each: Phase 1 original binary (AWS nodes 50e5f657…, node-zcu 92e2c7cd…, pool 3b90e83a…), rootkey absent, authkey present,
syncing false, chain 90031273 legacy config, full peer set (nodes four, pool three).
