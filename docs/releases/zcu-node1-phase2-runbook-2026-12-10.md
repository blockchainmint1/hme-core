# node1 — Phase 2 swap runbook (preparation authorised 2026-12-10 01:36 UTC)

Auditor: **preparation only**. Swap needs a fresh Step 1 (≤30 min), an auditor YES on it, and Bobby's go-ahead. Run as `ubuntu` on node1 (ip-10-7-3-195, rpc.zerochill.com).
Edits, exactly three: remove `--zcu.authkey`, extip → 34.203.169.66, remove `--nodiscover`. The API lists are already trimmed: Step 1 checks this and makes no change to them.
Original binary 50e5f657… is kept as geth.orig. After the restart: the four baseline peer ids (node2, node3, node-zcu, pool) back within 10 min over IPC. Live arguments token-exact (Phase 1 minus authkey and nodiscover, public extip). Exact config rule. Rollback to the Phase 1 wrapper and geth.orig. Common-height agreement is checked against node-zcu.honest.money, since rpc.zerochill.com is node1 itself. The auditor confirms from outside that rpc.zerochill.com returns with the new client string.

## Step 1

```bash
bash <<'P2N1_STEP1'
set -euo pipefail
[ "$(hostname -s)" = ip-10-7-3-195 ] || { echo 'STOP: node1 only'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service; N=/opt/zcu-phase2/geth
H0=50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
H1=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
date -u
[ "$(sudo sha256sum $B | awk '{print $1}')" = "$H0" ] || { echo 'STOP: live binary not Phase 1 original'; exit 1; }
[ "$(sudo sha256sum $N | awk '{print $1}')" = "$H1" ] || { echo 'STOP: staged binary not 5549e78a'; exit 1; }
[ "$(systemctl is-active $U)" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(pgrep -cx geth)" = 1 ] || { echo 'STOP: not exactly one geth'; exit 1; }
! sudo grep -q rootkey $L || { echo 'STOP: rootkey back in launcher'; exit 1; }
SY=$(sudo "$B" attach --exec 'eth.syncing' "$S"); [ "$SY" = false ] || { echo "STOP: syncing $SY"; exit 1; }
D=/mnt/data/zcu-mainnet/phase2-backup-$(date -u +%Y%m%dT%H%M%SZ)
sudo install -d -m 700 -o root -g root "$D"
sudo cp -p $B "$D/geth.orig"; sudo cp -p $L "$D/start-mainnet-geth.sh.orig"
sudo systemctl cat $U | sudo tee "$D/unit.orig" >/dev/null
sudo stat -c '%U:%G %a' $B | sudo tee "$D/binary.perms"
sudo "$B" attach --exec 'admin.peers.map(function(p){return p.id}).sort().join(" ")' "$S" | tr -d '"' | tr ' ' '\n' | sudo tee "$D/peers.baseline"
sudo cp /proc/$(pgrep -x geth)/cmdline "$D/cmdline.orig"
command -v python3 >/dev/null || { echo 'STOP: python3 missing (needed by the Step 2 config gate)'; exit 1; }
sudo "$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" | sudo tee "$D/config.baseline"
sudo "$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"' | sudo tee "$D/head.baseline"
[ "$(sudo grep -c . "$D/peers.baseline")" = 4 ] || { echo 'STOP: not 4 peers'; exit 1; }
sudo tee "$D/edit.pl" >/dev/null <<'EDITPL'
local $/; $_=<STDIN>; my %n; my $M="\x01";
$n{authkey} = s/--zcu\.authkey(?:=|[ \t]+|[ \t]*\\?\n[ \t]*)[^\s\\]+/$M/g;
$n{nodiscover} = s/--nodiscover(?![\w.-])/$M/g;
$n{nat} = s/(--nat(?:=|[ \t]+|[ \t]*\\?\n[ \t]*)["']?extip:)[0-9.]+/${1}34.203.169.66/g;
s/^[ \t]*$M[ \t]*\\?\n//mg; s/[ \t]*$M//g;
print; print STDERR join(" ", map {"$_=$n{$_}"} sort keys %n), "\n";
EDITPL
sudo grep -q 'api eth,net,web3,txpool,scrypt' "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: API lists not already trimmed'; exit 1; }
sudo cat "$D/start-mainnet-geth.sh.orig" | sudo perl "$D/edit.pl" 2>/tmp/p2counts | sudo tee "$D/start-mainnet-geth.sh.new" >/dev/null
CN=$(cat /tmp/p2counts); echo "edits: $CN"
[ "$CN" = "authkey=1 nat=1 nodiscover=1" ] || { echo 'STOP: launcher not as expected — send me this output'; exit 1; }
sudo bash -n "$D/start-mainnet-geth.sh.new"
! sudo grep -qE 'authkey|rootkey|nodiscover' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: certificate/nodiscover still present'; exit 1; }
sudo grep -q 'extip:34.203.169.66' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: extip not set'; exit 1; }
sudo sha256sum "$D/geth.orig" "$D/start-mainnet-geth.sh.orig" "$D/unit.orig" "$D/start-mainnet-geth.sh.new" | sudo tee "$D/SHA256SUMS"
echo '=== Launcher diff (must touch only authkey, nodiscover, nat extip; API lists unchanged) ==='
sudo diff "$D/start-mainnet-geth.sh.orig" "$D/start-mainnet-geth.sh.new" || true
echo "$D" | sudo tee /mnt/data/zcu-mainnet/phase2-current >/dev/null
echo "P2 NODE1 STEP1 OK backup=$D — nothing live changed; send output, do not run Step 2 until approved"
P2N1_STEP1
```

## Step 2 (only after both approvals)

```bash
bash <<'P2N1_STEP2'
set -uo pipefail
[ "$(hostname -s)" = ip-10-7-3-195 ] || { echo 'STOP: node1 only'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service; N=/opt/zcu-phase2/geth
H1=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
D=$(sudo cat /mnt/data/zcu-mainnet/phase2-current)
sudo cmp -s $L "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: launcher changed since Step 1'; exit 1; }
sudo cmp -s $B "$D/geth.orig" || { echo 'STOP: binary changed since Step 1'; exit 1; }
[ "$(sudo sha256sum $N | awk '{print $1}')" = "$H1" ] || { echo 'STOP: staged binary changed'; exit 1; }
age=$(( $(date +%s) - $(sudo stat -c %Y "$D/peers.baseline") ))
[ $age -le 1800 ] || { echo 'STOP: Step 1 older than 30 min; rerun Step 1'; exit 1; }
OWN=$(sudo awk '{print $1}' "$D/binary.perms"); MOD=$(sudo awk '{print $2}' "$D/binary.perms")
put_bin(){ sudo cp "$1" "$B.swap" && sudo chown "$OWN" "$B.swap" && sudo chmod "$MOD" "$B.swap" && sudo mv -f "$B.swap" "$B"; }
rollback(){ echo "ROLLBACK: $1"; put_bin "$D/geth.orig"; sudo sh -c "cat '$D/start-mainnet-geth.sh.orig' > '$L'"
  sudo systemctl restart $U; sleep 30; systemctl is-active $U; sudo sha256sum /proc/$(pgrep -x geth)/exe; sudo ps -ww -C geth -o args; exit 2; }
put_bin "$N" || { echo 'STOP: could not place binary (nothing restarted)'; put_bin "$D/geth.orig"; exit 1; }
[ "$(sudo sha256sum $B | awk '{print $1}')" = "$H1" ] || rollback 'placed binary hash wrong'
sudo sh -c "cat '$D/start-mainnet-geth.sh.new' > '$L'"
echo "placed: $(sudo sha256sum $B)  original kept: $D/geth.orig"
date -u; sudo systemctl restart $U
act=0; for i in $(seq 1 12); do sleep 5; [ "$(systemctl is-active $U)" = active ] && { act=1; break; }; done
[ $act = 1 ] || rollback 'service not active within 60 s'
ok=0
for i in $(seq 1 60); do sleep 10
  sudo test -S $S || continue
  sudo "$B" attach --exec 'admin.peers.map(function(p){return p.id}).sort().join(" ")' $S 2>/dev/null | tr -d '"' | tr ' ' '\n' > /tmp/p2peers || continue
  if diff -q <(grep . /tmp/p2peers) <(sudo grep . "$D/peers.baseline") >/dev/null; then ok=1; break; fi
done
[ "$(systemctl is-active $U)" = active ] || rollback 'service not active'
[ "$(pgrep -cx geth)" = 1 ] || rollback 'not exactly one geth'
PID=$(pgrep -x geth)
[ "$(sudo sha256sum /proc/$PID/exe | awk '{print $1}')" = "$H1" ] || rollback 'running hash not 5549e78a'
A=$(sudo tr '\0' ' ' < /proc/$PID/cmdline)
echo "$A" | grep -qE 'rootkey|authkey' && rollback 'certificate option in live arguments'
echo "$A" | grep -q nodiscover && rollback 'nodiscover still live'
echo "$A" | grep -q 'extip:34.203.169.66' || rollback 'public extip missing'
sudo python3 - "$D/cmdline.orig" /proc/$PID/cmdline <<'ARGCHK' || rollback 'live arguments differ from Phase 1 with the three approved edits'
import sys,re
r=lambda p:[a.decode() for a in open(p,'rb').read().split(b'\0') if a]
o,l=r(sys.argv[1]),r(sys.argv[2]); e=[]; skip=False; c={'authkey':0,'nodiscover':0,'nat':0}
for i,a in enumerate(o):
    if skip: skip=False; continue
    if a=='--zcu.authkey': c['authkey']+=1; skip=True; continue
    if a.startswith('--zcu.authkey='): c['authkey']+=1; continue
    if a=='--nodiscover': c['nodiscover']+=1; continue
    if a.startswith('extip:'): c['nat']+=1; e.append('extip:34.203.169.66'); continue
    if a.startswith('--nat=extip:'): c['nat']+=1; e.append('--nat=extip:34.203.169.66'); continue
    e.append(a)
sys.exit(0 if c=={'authkey':1,'nodiscover':1,'nat':1} and l==e else 1)
ARGCHK
echo "live arguments: Phase 1 minus authkey and nodiscover, extip public (token-exact)"
V=$(sudo -u zcu "$B" version); echo "$V" | grep -E 'Version|Git Commit'
echo "$V" | grep -q '1.10.26-zcu-review2' && echo "$V" | grep -q a73df008 || rollback 'version/commit wrong'
[ $ok = 1 ] || { cat /tmp/p2peers; rollback 'the same 4 peers did not return within 10 min'; }
C=$(sudo "$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' $S)
CB=$(sudo cat "$D/config.baseline")
python3 - "$CB" "$C" <<'CFGCHK' || { echo "config now: $C"; rollback 'chain config changed beyond the one allowed zero field'; }
import json,sys
b=json.loads(json.loads(sys.argv[1])); n=json.loads(json.loads(sys.argv[2]))
if 'zcuUpgradeCoinbase' in b: sys.exit(1)
if n.get('zcuUpgradeCoinbase')!='0x'+'0'*40: sys.exit(1)
n.pop('zcuUpgradeCoinbase')
sys.exit(0 if n==b else 1)
CFGCHK
echo "config: baseline + zcuUpgradeCoinbase=0x0…0 only (auditor-approved exact rule)"
sudo journalctl -u $U --since '-11 min' --no-pager | grep -iE 'fatal|panic|crit' && rollback 'fatal messages'
echo "Process: $A" | cut -c1-900; echo "Peers restored:"; cat /tmp/p2peers
echo "(connection attempts from unknown addresses in the log are expected with discovery on; the firewall refuses them)"
b0=$(sudo cut -d' ' -f1 "$D/head.baseline"); echo "Baseline head $b0; waiting up to 15 min for a new block..."
nb=0; for i in $(seq 1 90); do h=$(sudo "$B" attach --exec 'eth.blockNumber' $S); [ "$h" -gt "$b0" ] && { nb=1; break; }; sleep 10; done
LH=$(sudo "$B" attach --exec 'eth.blockNumber+" "+eth.getBlock(eth.blockNumber).hash' $S | tr -d '"'); echo "Local: $LH"
HX=$(printf '0x%x' "${LH%% *}")
PH=$(curl -fsS --max-time 10 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HX\",false]}" https://node-zcu.honest.money | grep -o '"hash":"0x[0-9a-f]*"' | head -1)
echo "Public same height: $PH"
[ $nb = 1 ] || { echo 'HOLD: no new block in 15 min — nothing undone; send output'; exit 3; }
echo "$PH" | grep -q "${LH##* }" || { echo 'HOLD: hash differs from public at same height — send output'; exit 3; }
echo 'P2 NODE1 STEP2 DONE — Phase 2 passed on node1; send all output'
P2N1_STEP2
```

## Step 1 result — 2026-12-10 01:50:31 UTC
PASS. Backup phase2-backup-20261210T015031Z; head 73629; four peers; edits authkey=1 nat=1 nodiscover=1; diff touches only extip, nodiscover, authkey. Window closes 02:20 UTC. Awaiting auditor and owner approval.

## Auditor decision — 01:56 UTC
YES — node1 Step 2 only, on the 01:50:31 Step 1, valid until 02:20 UTC. Owner go-ahead pending.

Bobby approved node1 Step 2 at 01:58 UTC Dec 10.

## Step 2 result — 01:59 UTC
DONE. Running 5549e78a…, review2 at a73df008, token-exact args, four peers back, config rule passed, block 73630 0x03ca0cc7… matched node-zcu.honest.money.

## Auditor acceptance — 02:00 UTC
Accepted from outside: rpc.zerochill.com answers v1.10.26-zcu-review2-a73df008-20261129 at 73,630. 3/5 through Phase 2.
