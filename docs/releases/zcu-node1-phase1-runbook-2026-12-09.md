# node1 — Phase 1 restart runbook (auditor approved 2026-12-09)

Auditor approval: **node1 Phase 1 only** (02:49 UTC). Bobby approved this node1-only maintenance window at 02:58 UTC on 2026-12-09.
Not authorized: any other host, Phase 2, certificate deletion, binary swap, firewall change, public P2P,
economics change, `geth init`, systemd reload or any other service restart.

Run on node1 as root (`sudo -i` first): Step 1, then the pool check on the pool, then Step 2 on node1
within 30 minutes of Step 1. Common-height hash checks use node-zcu.honest.money because
rpc.zerochill.com is node1. Unit `zcu-mainnet-geth.service`, `User=zcu`, wrapper
`/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh`; only the wrapper changes. Peer direction is not
checked: all four peer IDs (node2, node3, pool, node-zcu) must return within 10 minutes, and
rpc.zerochill.com must answer with the same client within five minutes. Public RPC goes dark briefly.

## Step 1 — fresh checks, root-only backups and candidate wrapper (nothing live changes)

```bash
bash <<'N1_STEP1'
set -euo pipefail
[ "$(hostname -s)" = ip-10-7-3-195 ] || { echo 'STOP: node1 only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service
H=50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
date -u
[ "$(sha256sum "$B" | awk '{print $1}')" = "$H" ] || { echo 'STOP: binary changed'; exit 1; }
[ "$(systemctl is-active "$U")" = active ] || { echo 'STOP: service not active'; exit 1; }
mapfile -t P < <(pgrep -x geth)
[ "${#P[@]}" = 1 ] || { echo 'STOP: expected exactly one geth'; exit 1; }
[ "$(ps -p "${P[0]}" -o user= | xargs)" = zcu ] || { echo 'STOP: process user changed'; exit 1; }
A=$(tr '\0' ' ' < "/proc/${P[0]}/cmdline")
case "$A" in *--zcu.rootkey*) ;; *) echo 'STOP: rootkey absent before Phase 1'; exit 1;; esac
case "$A" in *--zcu.authkey*) ;; *) echo 'STOP: authkey missing'; exit 1;; esac
[ "$(grep -cF -- '--zcu.rootkey' "$L")" = 1 ] || { echo 'STOP: rootkey wrapper entry changed'; exit 1; }
grep -qF -- '--zcu.authkey' "$L" || { echo 'STOP: wrapper authkey missing'; exit 1; }
[ -z "$(systemctl show "$U" -p DropInPaths --value)" ] || { echo 'STOP: unexpected unit drop-in'; exit 1; }
[ "$("$B" attach --exec 'eth.syncing' "$S")" = false ] || { echo 'STOP: syncing'; exit 1; }
V=$("$B" attach --exec 'admin.nodeInfo.name' "$S" | tr -d '"')
case "$V" in *0060dcca*) ;; *) echo 'STOP: build changed'; exit 1;; esac
D=/mnt/data/zcu-mainnet/phase1-backup-$(date -u +%Y%m%dT%H%M%SZ)
install -d -m 700 -o root -g root "$D"
cp -p "$B" "$D/geth.orig"; cp -p "$L" "$D/start-mainnet-geth.sh.orig"
cp -p /etc/systemd/system/zcu-mainnet-geth.service "$D/zcu-mainnet-geth.service.orig"
systemctl --no-pager cat "$U" > "$D/unit.cat"
stat -c '%U:%G %a' "$L" > "$D/launcher.perms"
"$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" > "$D/config.baseline"
[ "$("$B" attach --exec 'admin.nodeInfo.protocols.eth.config.chainId' "$S")" = 90031273 ] || { echo 'STOP: chain ID changed'; exit 1; }
[ "$("$B" attach --exec 'admin.nodeInfo.protocols.eth.config.scrypt.requiredCoinbaseAddress' "$S" | tr -d '"')" = 0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe ] || { echo 'STOP: payout changed'; exit 1; }
[ "$("$B" attach --exec 'admin.nodeInfo.protocols.eth.config.scrypt.requiredCoinbaseActivationHeight' "$S")" = 1 ] || { echo 'STOP: payout height changed'; exit 1; }
[ "$("$B" attach --exec 'typeof admin.nodeInfo.protocols.eth.config.zcuUpgrade' "$S" | tr -d '"')" = undefined ] || { echo 'STOP: economics upgrade configured'; exit 1; }
"$B" attach --exec 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n' > "$D/peers.baseline.full"
awk '{print $1}' "$D/peers.baseline.full" | sort > "$D/peers.baseline"
cat > "$D/peers.expected" <<'PEERS'
5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69
c4cac9c1a0d5886dd4551ee836e328b3ad473fcad156da439d46a05c46f2a9ca
f2ed0e85ab58973f341d4e455c3e8948bf1bb30201076b6dc6a1f20f54f3be7c
PEERS
diff -u "$D/peers.expected" "$D/peers.baseline" || { echo 'STOP: peer identities changed'; exit 1; }
[ "$(grep -c . "$D/peers.baseline")" = 4 ] || { echo 'STOP: not exactly 4 peers'; exit 1; }
! ss -tuna | grep -qF 44.221.253.136 || { echo 'STOP: connection with 44.221.253.136'; exit 1; }
HEAD=$("$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"')
echo "$HEAD" > "$D/head.baseline"
BN=${HEAD%% *}; BH=${HEAD#* }; HEX=$(printf '0x%x' "$BN")
PUBLIC=$(curl -fsS --max-time 15 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HEX\",false]}" https://node-zcu.honest.money | python3 -c 'import json,sys; b=json.load(sys.stdin).get("result") or {}; print((str(int(b["number"],16))+" "+b["hash"]) if b else "MISSING")')
[ "$PUBLIC" = "$BN $BH" ] || { echo "STOP: public hash mismatch local=$HEAD public=$PUBLIC"; exit 1; }
sed -E 's#--zcu\.rootkey[[:space:]]+[^[:space:]]+##' "$D/start-mainnet-geth.sh.orig" > "$D/start-mainnet-geth.sh.new"
bash -n "$D/start-mainnet-geth.sh.new"
! grep -qF -- '--zcu.rootkey' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: rootkey still present'; exit 1; }
grep -qF -- '--zcu.authkey' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: authkey lost'; exit 1; }
sha256sum "$D/geth.orig" "$D/start-mainnet-geth.sh.orig" "$D/zcu-mainnet-geth.service.orig" "$D/unit.cat" "$D/start-mainnet-geth.sh.new" > "$D/SHA256SUMS"
[ "$(sha256sum "$D/geth.orig" | awk '{print $1}')" = "$H" ] || { echo 'STOP: backup binary bad'; exit 1; }
echo '=== Wrapper diff (must remove only rootkey and its path) ==='
diff "$D/start-mainnet-geth.sh.orig" "$D/start-mainnet-geth.sh.new" || true
cat "$D/SHA256SUMS"; echo "Local/public head: $HEAD"; cat "$D/peers.baseline.full"
echo "$D" > /mnt/data/zcu-mainnet/phase1-current
echo "NODE1 STEP1 OK backup=$D — nothing live changed; run pool check, then Step 2 within 30 min"
N1_STEP1
```

## Pool check — required immediately before Step 2 (read-only)

```bash
bash <<'POOL_BEFORE_N1'
set -euo pipefail
mapfile -t P < <(pgrep -u zcu -x geth)
[ "${#P[@]}" = 1 ] || { echo 'STOP: expected exactly one zcu geth'; exit 1; }
PID=${P[0]}; B=$(sudo readlink -f "/proc/$PID/exe")
D=$(python3 - "$PID" <<'PY'
import sys
args=[a.decode() for a in open(f'/proc/{sys.argv[1]}/cmdline','rb').read().split(b'\0') if a]
for i,a in enumerate(args):
    if a == '--datadir' and i+1 < len(args): print(args[i+1]); break
    if a.startswith('--datadir='): print(a.split('=',1)[1]); break
else: raise SystemExit('STOP: no explicit datadir')
PY
)
S="$D/geth.ipc"
date -u
PEERS=$(sudo -u zcu "$B" attach --exec 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n')
printf '%s\n' "$PEERS"
for ID in 5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864 50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b 7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69; do
  printf '%s\n' "$PEERS" | grep -F "$ID" >/dev/null || { echo "STOP: pool missing AWS peer $ID"; exit 1; }
done
echo 'POOL CHECK OK — all three AWS node IDs present; no changes made'
POOL_BEFORE_N1
```

## Step 2 — apply, restart node1 only, verify or automatically roll back

```bash
bash <<'N1_STEP2'
set -uo pipefail
[ "$(hostname -s)" = ip-10-7-3-195 ] || { echo 'STOP: node1 only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service
H=50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
D=$(cat /mnt/data/zcu-mainnet/phase1-current)
cmp -s "$L" "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: wrapper changed since Step 1'; exit 1; }
age=$(( $(date +%s) - $(stat -c %Y "$D/peers.baseline") ))
[ "$age" -le 1800 ] || { echo 'STOP: Step 1 older than 30 min; rerun Step 1'; exit 1; }
rollback(){ echo "ROLLBACK: $1"; cat "$D/start-mainnet-geth.sh.orig" > "$L"; systemctl restart "$U"; sleep 20; systemctl is-active "$U"; ps -ww -C geth -o user=,pid=,args=; exit 2; }
fatal_check(){ journalctl -u "$U" --since "$START" --no-pager | grep -iE 'fatal|panic' >/dev/null; }
cat "$D/start-mainnet-geth.sh.new" > "$L"
START=$(date -u +'%Y-%m-%d %H:%M:%S UTC'); date -u; systemctl restart "$U"
active=0
for i in $(seq 1 12); do
  [ "$(systemctl is-active "$U")" = active ] && [ -S "$S" ] && { active=1; break; }
  sleep 5
done
[ "$active" = 1 ] || rollback 'service not active with IPC within 60 seconds'
mapfile -t P < <(pgrep -x geth)
[ "${#P[@]}" = 1 ] || rollback 'not exactly one geth'
[ "$(ps -p "${P[0]}" -o user= | xargs)" = zcu ] || rollback 'process user changed'
[ "$(sha256sum "/proc/${P[0]}/exe" | awk '{print $1}')" = "$H" ] || rollback 'running executable hash differs'
A=$(tr '\0' ' ' < "/proc/${P[0]}/cmdline")
case "$A" in *--zcu.rootkey*) rollback 'rootkey still in process';; esac
case "$A" in *--zcu.authkey*) ;; *) rollback 'authkey missing from process';; esac
fatal_check && rollback 'fatal or panic message after restart'
ok=0
for i in $(seq 1 60); do
  fatal_check && rollback 'fatal or panic while waiting for peers'
  "$B" attach --exec 'admin.peers.map(function(p){return p.id}).sort().join(" ")' "$S" 2>/dev/null | tr -d '"' | tr ' ' '\n' > /tmp/n1-p1-peers || true
  if diff -q /tmp/n1-p1-peers "$D/peers.baseline" >/dev/null 2>&1; then ok=1; break; fi
  sleep 10
done
[ "$ok" = 1 ] || { cat /tmp/n1-p1-peers; rollback 'the same 4 peer IDs did not return within 10 min'; }
C=$("$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S")
[ "$C" = "$(cat "$D/config.baseline")" ] || rollback 'stored chain config changed'
echo '=== Process and restored peers ==='; ps -ww -p "${P[0]}" -o user=,pid=,args=; cat /tmp/n1-p1-peers
b0=$(cut -d' ' -f1 "$D/head.baseline"); echo "Baseline head $b0; waiting up to 15 min for a new block..."
new=0
for i in $(seq 1 90); do
  fatal_check && rollback 'fatal or panic while waiting for a block'
  h=$("$B" attach --exec 'eth.blockNumber' "$S" 2>/dev/null) || h=0
  if [ "$h" -gt "$b0" ]; then new=1; break; fi
  sleep 10
done
[ "$new" = 1 ] || rollback 'no new block within 15 min'
HEAD=$("$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"')
BN=${HEAD%% *}; BH=${HEAD#* }; HEX=$(printf '0x%x' "$BN")
PUBLIC=$(curl -fsS --max-time 15 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HEX\",false]}" https://node-zcu.honest.money | python3 -c 'import json,sys; b=json.load(sys.stdin).get("result") or {}; print((str(int(b["number"],16))+" "+b["hash"]) if b else "MISSING")')
[ "$PUBLIC" = "$BN $BH" ] || rollback "public hash mismatch local=$HEAD public=$PUBLIC"
fatal_check && rollback 'fatal or panic at final check'
echo "New local/public block: $HEAD"
sha256sum "/proc/${P[0]}/exe"
ss -tn state established '( sport = :31347 or dport = :31347 )'
journalctl -u "$U" --since "$START" --no-pager | grep -iE 'fatal|panic' || true
RPCOK=0; R=
for i in $(seq 1 30); do
  R=$(curl -fsS --max-time 10 -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"web3_clientVersion","params":[]}' https://rpc.zerochill.com 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin).get("result",""))' 2>/dev/null) || R=
  case "$R" in *0060dcca*) RPCOK=1; break;; esac
  sleep 10
done
[ "$RPCOK" = 1 ] || rollback 'rpc.zerochill.com did not answer with the same client'
echo "rpc.zerochill.com client: $R"
echo 'NODE1 STEP2 DONE — Phase 1 passed; paste all output for auditor review'
N1_STEP2
```

Rollback restores only the backed-up wrapper and restarts only `zcu-mainnet-geth.service`.
It never force-kills, touches chain data, deletes certificates, changes the service
user or restarts mining/stratum/other coins. If the wrapper was already restored, do
not repeat Step 2; send all output. Phase 2 and every other host remain on hold.
