# ZCU node3 Phase 1 — read-only refresh (2026-12-09)

Read-only. Changes no service, file, firewall, certificate or chain data. Does not authorize a restart.
Run on node3 (private IP 10.7.36.88, public 52.54.211.140 / scan.zerochill.com BlockScout) as `ubuntu`.

```bash
bash <<'NODE3_REFRESH'
set -uo pipefail
hostname -I | grep -qw 10.7.36.88 || { echo 'STOP: node3 only'; exit 1; }
H=50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
date -u; hostname
mapfile -t P < <(pgrep -x geth)
[ "${#P[@]}" = 1 ] || { echo "STOP: expected one geth, found ${#P[@]}"; exit 1; }
PID=${P[0]}; PU=$(ps -p "$PID" -o user= | xargs)
echo "=== Process (user $PU) ==="; ps -p "$PID" -o user=,pid=,args=
UNIT=$(systemctl status "$PID" --no-pager 2>/dev/null | head -1 | awk '{print $2}')
echo "=== Unit: $UNIT ==="; systemctl is-active "$UNIT"
systemctl --no-pager cat "$UNIT"
systemctl --no-pager show "$UNIT" -p FragmentPath -p DropInPaths -p User -p ExecStart
B=$(sudo readlink -f "/proc/$PID/exe"); echo "=== Binary: $B ==="
sudo sha256sum "/proc/$PID/exe" | grep -q "^$H" && echo "binary OK $H" || echo 'STOP: binary hash differs'
A=$(sudo tr '\0' ' ' < "/proc/$PID/cmdline")
case "$A" in *--zcu.rootkey*) echo 'rootkey present';; *) echo 'STOP: rootkey absent';; esac
case "$A" in *--zcu.authkey*) echo 'authkey present';; *) echo 'STOP: authkey missing';; esac
HTTPAPI=$(printf '%s\n' "$A" | grep -oE -- '--http\.api[= ][^ ]+' || echo 'none')
echo "HTTP API: $HTTPAPI (admin allowed on loopback for node3 in Phase 1)"
printf '%s\n' "$A" | grep -oE -- '--(http|ws)\.(addr|port|api)[= ][^ ]+' || true
echo "=== Listening RPC sockets (8545/8546 must be loopback or private only) ==="
sudo ss -ltnp | grep -E ':(8545|8546) ' || true
echo "=== BlockScout containers (read-only listing) ==="
sudo docker ps --format '{{.Names}} {{.Image}} {{.Status}}' 2>/dev/null || echo 'docker not present'
D=$(printf '%s\n' "$A" | grep -oE -- '--datadir[= ][^ ]+' | sed -E 's/--datadir[= ]//')
S="$D/geth.ipc"; G="sudo -u $PU $B attach --exec"
echo "=== Build, chain config ==="
$G 'admin.nodeInfo.name' "$S"
$G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S"
echo "=== Sync and head ==="
$G 'eth.syncing' "$S"
$G 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S"
echo "=== Peers: id inbound remote ==="
$G 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n'
echo "=== P2P connections ==="; sudo ss -tun '( sport = :31347 or dport = :31347 )'
echo "=== 44.221.253.136 (empty is good) ==="; sudo ss -tuna | grep -F 44.221.253.136 || true
echo "=== Recent fatal messages (empty is good) ==="
sudo journalctl -u "$UNIT" --since '-30 min' --no-pager | grep -iE 'fatal|panic|crit' || true
echo 'NODE3 REFRESH COMPLETE — no changes made'
NODE3_REFRESH
```

Expected: one geth, hash 50e5f657…, build 0060dcca, both cert options present, HTTP/WS bound
to loopback/private only (admin allowed there), syncing false, chain ID 90031273 with legacy
payout and no zcuUpgrade, four peers (node1 and node2 outbound; pool and node-zcu inbound),
nothing from 44.221.253.136, BlockScout containers up. The workspace records BlockScout's
latest indexed block externally at the same time.
