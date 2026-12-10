#!/usr/bin/env bash
# Reviewed rollout candidate: run as root on one AWS ZCU host at a time.
set -uo pipefail

case "$(hostname -s)" in
  ip-10-7-16-154) NAME=node2; CORE='50fae3dfcf30667d 7d833ca7adf2e154 f2ed0e85ab58973f'; PUBLIC='https://node-zcu.honest.money https://rpc.zerochill.com' ;;
  ip-10-7-3-195)  NAME=node1; CORE='5086a904b050ced7 7d833ca7adf2e154 f2ed0e85ab58973f'; PUBLIC='https://node-zcu.honest.money' ;;
  ip-10-7-36-88)  NAME=node3; CORE='50fae3dfcf30667d 5086a904b050ced7 f2ed0e85ab58973f'; PUBLIC='https://node-zcu.honest.money https://rpc.zerochill.com' ;;
  *) echo 'STOP: node2, node1 or node3 only'; exit 1 ;;
esac

B=/mnt/data/zcu-mainnet/bin/geth
L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc
U=zcu-mainnet-geth.service
H=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
BOOT='enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347,enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347,enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347'

echo "=== $NAME $(hostname -s) $(date -u) ==="
[ "$(systemctl is-active "$U")" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(pgrep -cx geth)" = 1 ] || { echo 'STOP: expected exactly one geth'; exit 1; }
PID=$(pgrep -x geth)
[ "$(sha256sum /proc/$PID/exe | awk '{print $1}')" = "$H" ] || { echo 'STOP: running binary differs'; exit 1; }
[ "$("$B" attach --exec 'eth.syncing' "$S")" = false ] || { echo 'STOP: still syncing'; exit 1; }
command -v python3 >/dev/null || { echo 'STOP: python3 missing'; exit 1; }
command -v curl >/dev/null || { echo 'STOP: curl missing'; exit 1; }

D=/mnt/data/zcu-mainnet/bootnodes-backup-$(date -u +%Y%m%dT%H%M%SZ)
install -d -m 700 "$D" || exit 1
cp -a "$L" "$D/launcher.before" || exit 1
cp "/proc/$PID/cmdline" "$D/cmdline.before" || exit 1
"$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" > "$D/config.before" || exit 1
"$B" attach --exec 'eth.blockNumber' "$S" > "$D/head.before" || exit 1

python3 - "$L" "$BOOT" <<'PYEDIT' || { cp -a "$D/launcher.before" "$L"; echo 'STOP: could not edit launcher'; exit 1; }
import pathlib, re, sys
p = pathlib.Path(sys.argv[1])
boot = sys.argv[2]
text = p.read_text()
if '--bootnodes' in text:
    text, count = re.subn(r'--bootnodes(?:\s+|=)(?:"[^"]*"|\'[^\']*\'|[^\s]+)', f'--bootnodes "{boot}"', text)
    if count != 1:
        raise SystemExit('expected exactly one existing bootnodes setting')
    p.write_text(text)
    raise SystemExit(0)
lines = text.splitlines(keepends=True)
for i, line in enumerate(lines):
    if re.match(r'^\s*--datadir\b', line):
        lines.insert(i, f'  --bootnodes "{boot}" \\\n')
        break
else:
    raise SystemExit('no unquoted --datadir line; refusing generic edit')
p.write_text(''.join(lines))
PYEDIT

bash -n "$L" || { cp -a "$D/launcher.before" "$L"; echo 'STOP: bad launcher syntax; original restored'; exit 1; }
echo '=== Launcher diff: one bootnodes addition or replacement only ==='
diff -u "$D/launcher.before" "$L" || true

rollback() {
  echo "ROLLBACK: $1"
  cp -a "$D/launcher.before" "$L"
  systemctl restart "$U"
  sleep 30
  systemctl is-active "$U" || true
  exit 2
}

date -u
systemctl restart "$U" || rollback 'restart command failed'
active=0
for _ in $(seq 1 12); do
  sleep 5
  [ "$(systemctl is-active "$U")" = active ] && { active=1; break; }
done
[ "$active" = 1 ] || rollback 'service not active within 60 seconds'
[ "$(pgrep -cx geth)" = 1 ] || rollback 'not exactly one geth'
PID=$(pgrep -x geth)
[ "$(sha256sum /proc/$PID/exe | awk '{print $1}')" = "$H" ] || rollback 'running binary changed'

python3 - "$D/cmdline.before" "/proc/$PID/cmdline" "$BOOT" <<'PYARGS' || rollback 'live arguments differ beyond bootnodes'
import sys
read = lambda p: [x.decode() for x in open(p, 'rb').read().split(b'\0') if x]
def without_boot(args):
    if '--bootnodes' not in args:
        return args, None
    i = args.index('--bootnodes')
    if i + 1 >= len(args):
        raise SystemExit(1)
    return args[:i] + args[i+2:], args[i+1]
old, new, boot = read(sys.argv[1]), read(sys.argv[2]), sys.argv[3]
old_rest, old_boot = without_boot(old)
new_rest, new_boot = without_boot(new)
if old_rest != new_rest or new_boot != boot:
    raise SystemExit(1)
PYARGS

"$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" > "$D/config.after" || rollback 'cannot read chain config'
cmp -s "$D/config.before" "$D/config.after" || rollback 'chain config changed'

peers_ok=0
for _ in $(seq 1 60); do
  if [ -S "$S" ]; then
    PEERS=$("$B" attach --exec 'admin.peers.map(function(p){return p.id}).join(" ")' "$S" 2>/dev/null || true)
    COUNT=$("$B" attach --exec 'admin.peers.length' "$S" 2>/dev/null || echo 0)
    missing=0
    for id in $CORE; do
      case "$PEERS" in *"$id"*) ;; *) missing=1 ;; esac
    done
    [ "$missing" = 0 ] && [ "${COUNT:-0}" -ge 4 ] && { peers_ok=1; break; }
  fi
  sleep 10
done
[ "$peers_ok" = 1 ] || rollback 'core peers did not return within 10 minutes'
echo 'Core public peers present; total peers:' "$COUNT"

H0=$(cat "$D/head.before")
new_block=0
for _ in $(seq 1 90); do
  HN=$("$B" attach --exec 'eth.blockNumber' "$S" 2>/dev/null || echo 0)
  [ "${HN:-0}" -gt "$H0" ] && { new_block=1; break; }
  sleep 10
done
[ "$new_block" = 1 ] || { echo 'HOLD: no new block within 15 minutes; nothing undone'; exit 3; }
LH=$("$B" attach --exec 'eth.blockNumber+" "+eth.getBlock(eth.blockNumber).hash' "$S" | tr -d '"')
HX=$(printf '0x%x' "${LH%% *}")
for R in $PUBLIC; do
  PH=
  for _ in $(seq 1 6); do
    PH=$(curl -fsS --max-time 10 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HX\",false]}" "$R" | grep -o '"hash":"0x[0-9a-f]*"' | head -1) || PH=
    echo "$PH" | grep -q "${LH##* }" && break
    sleep 10
  done
  echo "Public same height ($R): $PH"
  echo "$PH" | grep -q "${LH##* }" || { echo 'HOLD: public hash disagreement or unavailable endpoint after six tries; nothing undone'; exit 3; }
done

echo "Local: $LH"
echo "$NAME BOOTNODES DONE backup=$D — send output before starting the next host"
