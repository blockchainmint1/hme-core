# ZCU node-zcu Phase 1 — read-only refresh (2026-12-09)

The auditor accepted node2 Phase 1 at 02:06 UTC and requested this refresh before
 deciding whether to approve **node-zcu.honest.money Phase 1 only**. This document
changes no service, unit, firewall, certificate, binary, user or chain data. It does
not authorize a restart, Phase 2, public peering or economics changes.

Run A on node2, B on node-zcu and C on the pool. Paste all output back. The pool
check is needed because the auditor requires the pool to see all three AWS nodes.

## A — node2's two missing post-restart records

Run as `ubuntu` on `ip-10-7-16-154`:

```bash
bash <<'NODE2_POST'
set -euo pipefail
[ "$(hostname -s)" = ip-10-7-16-154 ] || { echo 'STOP: node2 only'; exit 1; }
mapfile -t P < <(pgrep -u zcu -x geth)
[ "${#P[@]}" = 1 ] || { echo 'STOP: expected exactly one zcu geth'; exit 1; }
date -u
systemctl is-active zcu-mainnet-geth.service
ps -p "${P[0]}" -o user=,pid=,args=
sudo sha256sum "/proc/${P[0]}/exe"
sudo ss -tn state established '( sport = :31347 or dport = :31347 )'
echo 'NODE2 POST-RESTART RECORD COMPLETE — no changes made'
NODE2_POST
```

Expected executable SHA256:
`50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77`.

## B — node-zcu read-only Phase 1 refresh

Run as `root` on `node-zcu` (DigitalOcean). This derives the executable and data
directory from the one running process rather than guessing paths.

```bash
bash <<'DO_REFRESH'
set -euo pipefail
[ "$(hostname -s)" = node-zcu ] || { echo 'STOP: DigitalOcean node-zcu only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
U=zcu-geth.service
H=92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd
date -u
[ "$(systemctl is-active "$U")" = active ] || { echo 'STOP: service not active'; exit 1; }
echo '=== Unit and service user ==='
systemctl --no-pager cat "$U"
systemctl --no-pager show "$U" -p FragmentPath -p DropInPaths -p User -p Group -p ExecStart
mapfile -t P < <(pgrep -x geth)
[ "${#P[@]}" = 1 ] || { echo 'STOP: expected exactly one geth'; exit 1; }
PID=${P[0]}
[ "$(ps -p "$PID" -o user= | xargs)" = zcu ] || { echo 'STOP: process user changed'; exit 1; }
B=$(readlink -f "/proc/$PID/exe")
[ "$(sha256sum "$B" | awk '{print $1}')" = "$H" ] || { echo 'STOP: binary changed'; exit 1; }
A=$(tr '\0' ' ' < "/proc/$PID/cmdline")
echo "=== Process ==="; ps -p "$PID" -o user=,pid=,args=
case "$A" in *--zcu.rootkey*) ;; *) echo 'STOP: rootkey absent before Phase 1'; exit 1;; esac
case "$A" in *--zcu.authkey*) ;; *) echo 'STOP: authkey missing'; exit 1;; esac
D=$(python3 - "$PID" <<'PY'
import sys
args = open(f'/proc/{sys.argv[1]}/cmdline', 'rb').read().split(b'\0')
args = [a.decode() for a in args if a]
for i, arg in enumerate(args):
    if arg == '--datadir' and i + 1 < len(args):
        print(args[i + 1]); break
    if arg.startswith('--datadir='):
        print(arg.split('=', 1)[1]); break
else:
    raise SystemExit('STOP: no explicit datadir')
PY
)
S="$D/geth.ipc"
[ -S "$S" ] || { echo "STOP: IPC socket missing: $S"; exit 1; }
echo "=== Binary and build ==="
sha256sum "$B"
V=$("$B" attach --exec 'web3.version.client' "$S" | tr -d '"')
echo "$V"
case "$V" in *a877cbb2*) ;; *) echo 'STOP: build changed'; exit 1;; esac
echo '=== Chain configuration ==='
C=$("$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S")
echo "$C"
[ "$("$B" attach --exec 'admin.nodeInfo.protocols.eth.config.chainId' "$S")" = 90031273 ] || { echo 'STOP: chain ID changed'; exit 1; }
[ "$("$B" attach --exec 'admin.nodeInfo.protocols.eth.config.scrypt.requiredCoinbaseAddress' "$S" | tr -d '"')" = 0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe ] || { echo 'STOP: payout changed'; exit 1; }
[ "$("$B" attach --exec 'admin.nodeInfo.protocols.eth.config.scrypt.requiredCoinbaseActivationHeight' "$S")" = 1 ] || { echo 'STOP: payout height changed'; exit 1; }
[ "$("$B" attach --exec 'typeof admin.nodeInfo.protocols.eth.config.zcuUpgrade' "$S" | tr -d '"')" = undefined ] || { echo 'STOP: economics upgrade configured'; exit 1; }
echo '=== Sync and head ==='
[ "$("$B" attach --exec 'eth.syncing' "$S")" = false ] || { echo 'STOP: syncing'; exit 1; }
"$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"'
echo '=== Peers: id, inbound, remote address ==='
PEERS=$("$B" attach --exec 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n')
printf '%s\n' "$PEERS"
[ "$(printf '%s\n' "$PEERS" | grep -c .)" = 3 ] || { echo 'STOP: not exactly 3 peers'; exit 1; }
printf '%s\n' "$PEERS" | awk '$2 != "false" {bad=1} END {exit bad}' || { echo 'STOP: expected all outbound'; exit 1; }
for IP in 34.203.169.66 34.204.141.211 52.54.211.140; do
  printf '%s\n' "$PEERS" | grep -F " $IP:" >/dev/null || { echo "STOP: missing AWS peer $IP"; exit 1; }
done
echo '=== Recent fatal messages (empty is good) ==='
journalctl -u "$U" --since '-30 min' --no-pager | grep -iE 'fatal|panic|crit' || true
echo 'DO REFRESH COMPLETE — no changes made; auditor must approve before restart'
DO_REFRESH
```

The three peer identities must be preserved verbatim for the later before/after
comparison. Expected remote addresses are node1 `34.203.169.66`, node2
`34.204.141.211` and node3 `52.54.211.140`; all must be outbound. No pool peer is
expected on this host. The original executable SHA256 and build must be
`92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd` / `a877cbb2`.
The live unit shows `User=zcu`, `Group=zcu` and
`ExecStart=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh`, contrary to the auditor's
root/direct-unit assumption. Keep that user and wrapper unchanged in Phase 1. The
auditor must acknowledge this correction before approving the restart.

## C — pool read-only view of the three AWS nodes

Run on the pool host. This uses the recorded `zcu` process user and its existing IPC;
it does not restart mining, geth, Yiimp or stratum.

```bash
bash <<'POOL_REFRESH'
set -euo pipefail
mapfile -t P < <(pgrep -u zcu -x geth)
[ "${#P[@]}" = 1 ] || { echo 'STOP: expected exactly one zcu geth'; exit 1; }
PID=${P[0]}
B=$(sudo readlink -f "/proc/$PID/exe")
A=$(sudo tr '\0' ' ' < "/proc/$PID/cmdline")
case "$A" in *--mine*) ;; *) echo 'STOP: not the mining process'; exit 1;; esac
D=$(python3 - "$PID" <<'PY'
import sys
args = open(f'/proc/{sys.argv[1]}/cmdline', 'rb').read().split(b'\0')
args = [a.decode() for a in args if a]
for i, arg in enumerate(args):
    if arg == '--datadir' and i + 1 < len(args):
        print(args[i + 1]); break
    if arg.startswith('--datadir='):
        print(arg.split('=', 1)[1]); break
else:
    raise SystemExit('STOP: no explicit datadir')
PY
)
S="$D/geth.ipc"
sudo -u zcu test -S "$S" || { echo 'STOP: IPC socket missing'; exit 1; }
date -u
ps -p "$PID" -o user=,pid=,args=
echo '=== Pool peers: id, inbound, remote address ==='
PEERS=$(sudo -u zcu "$B" attach --exec 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n')
printf '%s\n' "$PEERS"
for IP in 34.203.169.66 34.204.141.211 52.54.211.140; do
  printf '%s\n' "$PEERS" | grep -F " $IP:" >/dev/null || { echo "STOP: pool missing AWS peer $IP"; exit 1; }
done
echo 'POOL REFRESH COMPLETE — all three AWS nodes present; no changes made'
POOL_REFRESH
```

## Hold points

Send A, B and C together. The auditor still needs to approve the actual node-zcu
restart. A later restart procedure, if approved after the auditor acknowledges the
live-unit correction, must edit only the rootkey option in the startup wrapper. Since
the unit itself need not change, no daemon-reload is expected. Retain
authkey/files/`zcu` user and the original binary, and restore the same three peer IDs.
Nothing here performs that edit.
The separate `44.221.253.136` question must be resolved or removed with Bobby's
approval before node1; it does not block this read-only refresh.
