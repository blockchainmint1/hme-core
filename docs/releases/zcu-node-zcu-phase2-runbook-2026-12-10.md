# node-zcu — Phase 2 swap runbook (preparation authorised 2026-12-10 01:28 UTC)

Auditor: **preparation only**. The swap needs a fresh Step 1 (≤30 min old), an auditor YES on that output, and Bobby's go-ahead.
Run as `root` on node-zcu (165.232.175.40, `zcu-geth.service`, `User=zcu`, wrapper `/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh`). Not authorised: other hosts, firewall changes, `geth init`, daemon-reload, economics, certificate file deletion.

Differences from node2: the original binary is 92e2c7cd…73bd (kept as geth.orig). Wrapper edits are limited to removing `--zcu.authkey <path>` and the duplicate (second) `--http.vhosts` / `--http.corsdomain` pair. The first pair must be identical. extip, nodiscover, API lists and the zcu user stay unchanged. Peers: the same three outbound ids within 10 min. The public RPC goes dark during the restart window, and the auditor confirms the new client string from outside.
Gates: the placed binary hashes to 5549e78a… before the restart; service active within 60 s; process user zcu; running hash 5549e78a…; version 1.10.26-zcu-review2 / a73df008. Live arguments must equal the Phase 1 live arguments with exactly those three removals (token-exact). Config = baseline + zero `zcuUpgradeCoinbase` only. No fatal lines. Otherwise automatic rollback to the Phase 1 wrapper and geth.orig. New block within 15 min and same-height agreement with rpc.zerochill.com, otherwise HOLD.
Tests: the wrapper editor was tested on continuation and single-line launchers; the argument check was tested for pass and mismatch.

## Step 1 — pre-flight, backups, candidate wrapper (nothing live changes)

```bash
bash <<'P2DO_STEP1'
set -euo pipefail
[ "$(hostname -s)" = node-zcu ] || { echo 'STOP: node-zcu only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-geth.service; N=/opt/zcu-phase2/geth
H0=92e2c7cd941485ffa8b8bb2c86ea82581e7f93a899e7c9921c0fb024751273bd
H1=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
date -u
command -v python3 >/dev/null || { echo 'STOP: python3 missing'; exit 1; }
[ "$(sha256sum $B | awk '{print $1}')" = "$H0" ] || { echo 'STOP: live binary not Phase 1 original'; exit 1; }
[ "$(sha256sum $N | awk '{print $1}')" = "$H1" ] || { echo 'STOP: staged binary not 5549e78a'; exit 1; }
[ "$(systemctl is-active $U)" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(pgrep -cx geth)" = 1 ] || { echo 'STOP: not exactly one geth'; exit 1; }
PID=$(pgrep -x geth); [ "$(ps -p $PID -o user= | xargs)" = zcu ] || { echo 'STOP: process user not zcu'; exit 1; }
! grep -q rootkey $L || { echo 'STOP: rootkey back in wrapper'; exit 1; }
[ -z "$(systemctl show $U -p DropInPaths --value)" ] || { echo 'STOP: unexpected unit drop-in'; exit 1; }
[ "$("$B" attach --exec 'eth.syncing' "$S")" = false ] || { echo 'STOP: syncing'; exit 1; }
D=/mnt/data/zcu-mainnet/phase2-backup-$(date -u +%Y%m%dT%H%M%SZ)
install -d -m 700 -o root -g root "$D"
cp -p $B "$D/geth.orig"; cp -p $L "$D/start-mainnet-geth.sh.orig"; systemctl --no-pager cat $U > "$D/unit.orig"
stat -c '%U:%G %a' $B > "$D/binary.perms"; cat "$D/binary.perms"
cp /proc/$PID/cmdline "$D/cmdline.orig"
"$B" attach --exec 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' "$S" | tr -d '"' | tr '|' '\n' | tee "$D/peers.baseline.full"
awk '{print $1}' "$D/peers.baseline.full" | sort > "$D/peers.baseline"
[ "$(grep -c . "$D/peers.baseline")" = 3 ] || { echo 'STOP: not 3 peers'; exit 1; }
awk '$2 != "false" {bad=1} END {exit bad}' "$D/peers.baseline.full" || { echo 'STOP: expected all outbound'; exit 1; }
"$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" | tee "$D/config.baseline"
"$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"' | tee "$D/head.baseline"
cat > "$D/args.py" <<'ARGSPY'
import sys
def strip(t,flag,which):
    idx=[i for i,a in enumerate(t) if a==flag or a.startswith(flag+'=')]
    if not idx: return t,0
    i=idx[0] if which=='all' else idx[-1]
    n=1 if '=' in t[i] else 2
    return t[:i]+t[i+n:],len(idx)
o=[a.decode() for a in open(sys.argv[1],'rb').read().split(b'\0') if a]
e,c1=strip(o,'--zcu.authkey','all'); e,c2=strip(e,'--http.vhosts','last'); e,c3=strip(e,'--http.corsdomain','last')
if (c1,c2,c3)!=(1,2,2): sys.exit('bad counts %s'%((c1,c2,c3),))
if len(sys.argv)>2:
    l=[a.decode() for a in open(sys.argv[2],'rb').read().split(b'\0') if a]
    sys.exit(0 if l==e else 'live args differ from expected')
print(' '.join(e))
ARGSPY
echo "Expected live arguments after swap:"; python3 "$D/args.py" "$D/cmdline.orig" || { echo 'STOP: live arguments not as expected (need authkey=1 vhosts=2 corsdomain=2)'; exit 1; }
cat > "$D/edit.pl" <<'EDITPL'
local $/; $_=<STDIN>; my %n; my $M="\x01"; my $SEP='(?:=|[ \t]+|[ \t]*\\\\?\n[ \t]*)';
$n{authkey} = s/--zcu\.authkey$SEP[^\s\\]+/$M/g;
for my $k (qw(vhosts corsdomain)) {
  my @m; while (/(--http\.$k$SEP([^\s\\]+))/g) { push @m, [$-[1], $+[1]-$-[1], $2]; }
  $n{$k}=scalar @m; $n{"${k}same"} = (@m==2 && $m[0][2] eq $m[1][2]) ? 1 : 0;
  substr($_, $m[-1][0], $m[-1][1]) = $M if @m==2 && $n{"${k}same"};
}
s/^[ \t]*$M[ \t]*\\?\n//mg; s/[ \t]*$M//g;
print; print STDERR join(" ", map {"$_=$n{$_}"} sort keys %n), "\n";
EDITPL
perl "$D/edit.pl" < "$D/start-mainnet-geth.sh.orig" 2>/tmp/p2counts > "$D/start-mainnet-geth.sh.new"
CN=$(cat /tmp/p2counts); echo "edits: $CN"
[ "$CN" = "authkey=1 corsdomain=2 corsdomainsame=1 vhosts=2 vhostssame=1" ] || { echo 'STOP: wrapper not as expected — send me this output'; exit 1; }
chown --reference=$L "$D/start-mainnet-geth.sh.new"; chmod --reference=$L "$D/start-mainnet-geth.sh.new"
bash -n "$D/start-mainnet-geth.sh.new"
! grep -qE 'authkey|rootkey' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: certificate option still present'; exit 1; }
[ "$(grep -o -- '--http.vhosts' "$D/start-mainnet-geth.sh.new" | wc -l)" = 1 ] && [ "$(grep -o -- '--http.corsdomain' "$D/start-mainnet-geth.sh.new" | wc -l)" = 1 ] || { echo 'STOP: vhosts/corsdomain not exactly once'; exit 1; }
sha256sum "$D/geth.orig" "$D/start-mainnet-geth.sh.orig" "$D/unit.orig" "$D/start-mainnet-geth.sh.new" | tee "$D/SHA256SUMS"
echo '=== Wrapper diff (must remove only authkey and the second vhosts/corsdomain pair) ==='
diff "$D/start-mainnet-geth.sh.orig" "$D/start-mainnet-geth.sh.new" || true
echo "$D" > /mnt/data/zcu-mainnet/phase2-current
echo "P2 NODE-ZCU STEP1 OK backup=$D — nothing live changed; send output, do not run Step 2 until approved"
P2DO_STEP1
```

## Step 2 — swap (only after auditor YES on a ≤30-min Step 1 and Bobby's go-ahead)

```bash
bash <<'P2DO_STEP2'
set -uo pipefail
[ "$(hostname -s)" = node-zcu ] || { echo 'STOP: node-zcu only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-geth.service; N=/opt/zcu-phase2/geth
H1=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
D=$(cat /mnt/data/zcu-mainnet/phase2-current)
cmp -s $L "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: wrapper changed since Step 1'; exit 1; }
cmp -s $B "$D/geth.orig" || { echo 'STOP: binary changed since Step 1'; exit 1; }
[ "$(sha256sum $N | awk '{print $1}')" = "$H1" ] || { echo 'STOP: staged binary changed'; exit 1; }
age=$(( $(date +%s) - $(stat -c %Y "$D/peers.baseline") ))
[ $age -le 1800 ] || { echo 'STOP: Step 1 older than 30 min; rerun Step 1'; exit 1; }
OWN=$(awk '{print $1}' "$D/binary.perms"); MOD=$(awk '{print $2}' "$D/binary.perms")
put_bin(){ cp "$1" "$B.swap" && chown "$OWN" "$B.swap" && chmod "$MOD" "$B.swap" && mv -f "$B.swap" "$B"; }
rollback(){ echo "ROLLBACK: $1"; put_bin "$D/geth.orig"; cat "$D/start-mainnet-geth.sh.orig" > "$L"
  systemctl restart $U; sleep 30; systemctl is-active $U; sha256sum /proc/$(pgrep -x geth)/exe; ps -ww -C geth -o user=,args=; exit 2; }
put_bin "$N" || { echo 'STOP: could not place binary (nothing restarted)'; put_bin "$D/geth.orig"; exit 1; }
[ "$(sha256sum $B | awk '{print $1}')" = "$H1" ] || rollback 'placed binary hash wrong'
cat "$D/start-mainnet-geth.sh.new" > "$L"
echo "placed: $(sha256sum $B)  original kept: $D/geth.orig"
START=$(date -u +'%Y-%m-%d %H:%M:%S UTC'); date -u; systemctl restart $U
act=0; for i in $(seq 1 12); do sleep 5; [ "$(systemctl is-active $U)" = active ] && { act=1; break; }; done
[ $act = 1 ] || rollback 'service not active within 60 s'
ok=0
for i in $(seq 1 60); do sleep 10
  test -S $S || continue
  "$B" attach --exec 'admin.peers.map(function(p){return p.id}).sort().join(" ")' $S 2>/dev/null | tr -d '"' | tr ' ' '\n' > /tmp/p2peers || continue
  if diff -q <(grep . /tmp/p2peers) <(grep . "$D/peers.baseline") >/dev/null; then ok=1; break; fi
done
[ "$(systemctl is-active $U)" = active ] || rollback 'service not active'
[ "$(pgrep -cx geth)" = 1 ] || rollback 'not exactly one geth'
PID=$(pgrep -x geth)
[ "$(ps -p $PID -o user= | xargs)" = zcu ] || rollback 'process user not zcu'
[ "$(sha256sum /proc/$PID/exe | awk '{print $1}')" = "$H1" ] || rollback 'running hash not 5549e78a'
python3 "$D/args.py" "$D/cmdline.orig" /proc/$PID/cmdline || rollback 'live arguments differ from Phase 1 minus the three approved removals'
A=$(tr '\0' ' ' < /proc/$PID/cmdline)
V=$(sudo -u zcu "$B" version); echo "$V" | grep -E 'Version|Git Commit'
echo "$V" | grep -q '1.10.26-zcu-review2' && echo "$V" | grep -q a73df008 || rollback 'version/commit wrong'
echo "client: $("$B" attach --exec 'admin.nodeInfo.name' $S)"
[ $ok = 1 ] || { cat /tmp/p2peers; rollback 'the same 3 peers did not return within 10 min'; }
C=$("$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' $S)
CB=$(cat "$D/config.baseline")
python3 - "$CB" "$C" <<'CFGCHK' || { echo "config now: $C"; rollback 'chain config changed beyond the one allowed zero field'; }
import json,sys
b=json.loads(json.loads(sys.argv[1])); n=json.loads(json.loads(sys.argv[2]))
if 'zcuUpgradeCoinbase' in b: sys.exit(1)
if n.get('zcuUpgradeCoinbase')!='0x'+'0'*40: sys.exit(1)
n.pop('zcuUpgradeCoinbase')
sys.exit(0 if n==b else 1)
CFGCHK
echo "config: baseline + zcuUpgradeCoinbase=0x0…0 only (auditor-approved exact rule)"
journalctl -u $U --since "$START" --no-pager | grep -iE 'fatal|panic|crit' && rollback 'fatal messages'
echo "Process: $A" | cut -c1-1200; echo "Peers restored:"; cat /tmp/p2peers
b0=$(cut -d' ' -f1 "$D/head.baseline"); echo "Baseline head $b0; waiting up to 15 min for a new block..."
nb=0; for i in $(seq 1 90); do h=$("$B" attach --exec 'eth.blockNumber' $S); [ "$h" -gt "$b0" ] && { nb=1; break; }; sleep 10; done
LH=$("$B" attach --exec 'eth.blockNumber+" "+eth.getBlock(eth.blockNumber).hash' $S | tr -d '"'); echo "Local: $LH"
HX=$(printf '0x%x' "${LH%% *}")
PH=$(curl -fsS --max-time 10 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HX\",false]}" https://rpc.zerochill.com | grep -o '"hash":"0x[0-9a-f]*"' | head -1)
echo "Public same height: $PH"
[ $nb = 1 ] || { echo 'HOLD: no new block in 15 min — nothing undone; send output'; exit 3; }
echo "$PH" | grep -q "${LH##* }" || { echo 'HOLD: hash differs from public at same height — send output'; exit 3; }
echo 'P2 NODE-ZCU STEP2 DONE — Phase 2 passed on node-zcu; send all output'
P2DO_STEP2
```

## 2026-12-10 01:31:27 Step 1 passed (head 73624, backup phase2-backup-20261210T013127Z); peers are node2/node1/node3 by IP (earlier "pool" label was wrong)

## 2026-12-10 01:33 auditor YES: Step 2 on the 01:31:27 Step 1 (valid until 02:01 UTC); Bobby go-ahead pending

## 2026-12-10 01:33 Bobby approved node-zcu Step 2

## 2026-12-10 01:34:15 Step 2: DONE
Running 1.10.26-zcu-review2 / a73df008 / 20261129, client Geth/v1.10.26-zcu-review2-a73df008-20261129; args token-exact; config baseline + zero field; same 3 peers; head 73626 0x280ced11…fb18a matched rpc.zerochill.com. Rollback copy phase2-backup-20261210T013127Z/geth.orig.
