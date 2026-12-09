# ZCU pool Phase 1 — read-only refresh (2026-12-09)

Read-only. Changes no service, file, firewall, mining, stratum or database. Run on the pool (`ip-172-31-83-232`) as `ubuntu`.

```bash
bash <<'POOL_REFRESH'
set -uo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
date -u; hostname
mapfile -t P < <(pgrep -u zcu -x geth)
[ "${#P[@]}" = 1 ] || { echo "STOP: expected one zcu geth, found ${#P[@]}"; exit 1; }
PID=${P[0]}
echo "=== Process ==="; ps -ww -p "$PID" -o user=,pid=,ppid=,args=
UNIT=$(systemctl status "$PID" --no-pager 2>/dev/null | head -1 | awk '{print $2}')
echo "=== Unit: $UNIT ==="; systemctl is-active "$UNIT"
systemctl --no-pager cat "$UNIT"
systemctl --no-pager show "$UNIT" -p FragmentPath -p DropInPaths -p User -p ExecStart
EX=$(systemctl show "$UNIT" -p ExecStart --value | grep -oE 'path=[^ ;]+' | head -1 | cut -d= -f2)
echo "=== ExecStart target: $EX ==="; file "$EX" 2>/dev/null
case "$(file -b "$EX" 2>/dev/null)" in *text*|*script*) echo 'LAUNCHER: wrapper script'; sudo cat "$EX";; *) echo 'LAUNCHER: inline flags in unit (edit needs daemon-reload)';; esac
B=$(sudo readlink -f "/proc/$PID/exe"); echo "=== Binary: $B ==="; sudo sha256sum "/proc/$PID/exe"
A=$(sudo tr '\0' ' ' < "/proc/$PID/cmdline")
for f in --zcu.rootkey --zcu.authkey --mine --miner.threads --miner.etherbase; do case "$A" in *"$f"*) echo "present $f";; *) echo "MISSING $f";; esac; done
printf '%s\n' "$A" | grep -oE -- '--(miner\.[a-z]+|http\.(addr|port|api)|ws\.(addr|port)|datadir)[= ][^ ]+' || true
D=$(printf '%s\n' "$A" | grep -oE -- '--datadir[= ][^ ]+' | sed -E 's/--datadir[= ]//'); S="$D/geth.ipc"
G="sudo -u zcu $B attach --exec"
echo "=== Build, chain config ==="; $G 'admin.nodeInfo.name' "$S"; $G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S"
echo "=== Mining ==="; $G 'eth.mining+" coinbase="+eth.coinbase' "$S"
$G 'eth.syncing' "$S"; $G 'eth.blockNumber+" "+eth.getBlock("latest").hash+" miner="+eth.getBlock("latest").miner+" ts="+eth.getBlock("latest").timestamp' "$S"
echo "=== Peers ==="; $G 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n'
echo "=== Aux work over loopback (read-only call) ==="
HP=$(printf '%s\n' "$A" | grep -oE -- '--http\.port[= ][0-9]+' | grep -oE '[0-9]+$'); HP=${HP:-8545}
curl -s -m 10 -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"scrypt_createAuxBlock","params":[]}' "http://127.0.0.1:$HP" | head -c 400; echo
echo "=== Who talks to the ZCU RPC (Yiimp location) ==="; sudo ss -tnp | grep -E ":($HP|8748) " | head -20 || true
echo "=== Stratum / Yiimp processes ==="; ps -eo user=,pid=,args= | grep -iE 'stratum|yiimp|blocknotify' | grep -v grep | cut -c1-200 || true
echo "=== Stratum configs mentioning ZCU ==="; sudo grep -rilE 'zcu|zerochill' /var/stratum/config* 2>/dev/null | head; 
echo "=== Recent stratum log lines for ZCU ==="; sudo grep -hiE 'zcu|zerochill' /var/log/yiimp/*.log /var/stratum/*.log 2>/dev/null | tail -15 || true
echo "=== Recent fatal messages (empty is good) ==="; sudo journalctl -u "$UNIT" --since '-30 min' --no-pager | grep -iE 'fatal|panic|crit' || true
echo 'POOL REFRESH COMPLETE — no changes made'
POOL_REFRESH
```

Also from Yiimp's web admin, if easier: screenshot ZCU's coin page showing connected, recent shares, and last block found.
