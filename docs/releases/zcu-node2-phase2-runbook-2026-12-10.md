# Node2 — Phase 2 swap runbook (preparation approved 2026-12-10)

Auditor approval: **preparation only**. The swap needs a separate yes from the auditor and Bobby,
sent together with a fresh Step 1. Not authorized: any other host, firewall change, `geth init`,
daemon-reload, economics change, certificate file deletion.

Signed node2 row, exactly: release binary in place (original kept aside); `--zcu.authkey` removed;
`--nat extip` -> 34.204.141.211; `--nodiscover` removed; HTTP and WS API lists -> `eth,net,web3,txpool,scrypt`.
Everything else in the launcher is byte-identical (Step 1 prints the diff and fails closed unless
exactly api=2 authkey=1 nat=1 nodiscover=1 edits are made). Editor tested on continuation-style and
array-style launchers; blank lines and other bytes preserved.

Gates (Step 2): running hash 5549e78a…; version 1.10.26-zcu-review2 / a73df008; neither certificate
option nor nodiscover in live args; same four peer ids over IPC within 10 min; config equal to baseline plus exactly
`zcuUpgradeCoinbase`=0x000…000 (auditor rule 2026-12-10, after the 01:06 rollback; any other difference rolls back); no fatal lines -> otherwise automatic rollback to the Phase 1 wrapper and binary (never rootkey).
New block within 15 min and same-height hash agreement with rpc.zerochill.com -> otherwise HOLD (nothing undone).
Expected: unknown-address connection attempts in logs once discovery is on; firewall refuses them.

Recipe note (auditor): written release recipe now includes `GOROOT=/usr/local/go`.

## Step 1 — fresh pre-flight, backups, candidate launcher (changes nothing live)

```bash
bash <<'P2N2_STEP1'
set -euo pipefail
[ "$(hostname -s)" = ip-10-7-16-154 ] || { echo 'STOP: node2 only'; exit 1; }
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
command -v python3 >/dev/null || { echo 'STOP: python3 missing (needed by the Step 2 config gate)'; exit 1; }
sudo "$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" | sudo tee "$D/config.baseline"
sudo "$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"' | sudo tee "$D/head.baseline"
[ "$(sudo grep -c . "$D/peers.baseline")" = 4 ] || { echo 'STOP: not 4 peers'; exit 1; }
sudo tee "$D/edit.pl" >/dev/null <<'EDITPL'
local $/; $_=<STDIN>; my %n; my $M="\x01";
$n{authkey} = s/--zcu\.authkey(?:=|[ \t]+|[ \t]*\\?\n[ \t]*)[^\s\\]+/$M/g;
$n{nodiscover} = s/--nodiscover(?![\w.-])/$M/g;
$n{nat} = s/(--nat(?:=|[ \t]+|[ \t]*\\?\n[ \t]*)["']?extip:)[0-9.]+/${1}34.204.141.211/g;
$n{api} = s/(--(?:http|ws)\.api(?:=|[ \t]+|[ \t]*\\?\n[ \t]*))["']?[A-Za-z0-9_,]+["']?/${1}eth,net,web3,txpool,scrypt/g;
s/^[ \t]*$M[ \t]*\\?\n//mg; s/[ \t]*$M//g;
print; print STDERR join(" ", map {"$_=$n{$_}"} sort keys %n), "\n";
EDITPL
sudo cat "$D/start-mainnet-geth.sh.orig" | sudo perl "$D/edit.pl" 2>/tmp/p2counts | sudo tee "$D/start-mainnet-geth.sh.new" >/dev/null
CN=$(cat /tmp/p2counts); echo "edits: $CN"
[ "$CN" = "api=2 authkey=1 nat=1 nodiscover=1" ] || { echo 'STOP: launcher not as expected — send me this output'; exit 1; }
sudo bash -n "$D/start-mainnet-geth.sh.new"
! sudo grep -qE 'authkey|rootkey|nodiscover' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: certificate/nodiscover still present'; exit 1; }
sudo grep -q 'extip:34.204.141.211' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: extip not set'; exit 1; }
sudo sha256sum "$D/geth.orig" "$D/start-mainnet-geth.sh.orig" "$D/unit.orig" "$D/start-mainnet-geth.sh.new" | sudo tee "$D/SHA256SUMS"
echo '=== Launcher diff (must touch only authkey, nodiscover, nat extip, the two api lists) ==='
sudo diff "$D/start-mainnet-geth.sh.orig" "$D/start-mainnet-geth.sh.new" || true
echo "$D" | sudo tee /mnt/data/zcu-mainnet/phase2-current >/dev/null
echo "P2 NODE2 STEP1 OK backup=$D — nothing live changed; send output, do not run Step 2 until approved"
P2N2_STEP1
```

## Step 2 — swap and restart node2 only (run only after both approvals)

```bash
bash <<'P2N2_STEP2'
set -uo pipefail
[ "$(hostname -s)" = ip-10-7-16-154 ] || { echo 'STOP: node2 only'; exit 1; }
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
echo "$A" | grep -q 'extip:34.204.141.211' || rollback 'public extip missing'
[ "$(echo "$A" | grep -o 'api eth,net,web3,txpool,scrypt' | wc -l)" = 2 ] || rollback 'API lists not trimmed'
echo "$A" | grep -qE 'debug|admin' && rollback 'debug/admin still in API lists'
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
PH=$(curl -fsS --max-time 10 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HX\",false]}" https://rpc.zerochill.com | grep -o '"hash":"0x[0-9a-f]*"' | head -1)
echo "Public same height: $PH"
[ $nb = 1 ] || { echo 'HOLD: no new block in 15 min — nothing undone; send output'; exit 3; }
echo "$PH" | grep -q "${LH##* }" || { echo 'HOLD: hash differs from public at same height — send output'; exit 3; }
echo 'P2 NODE2 STEP2 DONE — Phase 2 passed on node2; send all output'
P2N2_STEP2
```

Dec 10 01:01 correction: first Step 1 stopped at the launcher edit (Permission denied) because the
shell redirect read the root-only backup as `ubuntu`; the backup is now read with sudo. Nothing live
changed; the 01:01 backup folder is left in place and a fresh Step 1 makes a new one.

Auditor YES (Dec 10 01:05 UTC) for node2 Step 2 only, window from 01:02:58 pre-flight (start by 01:33 UTC).
Step 2 now also gates: placed binary hash before restart (already present, printed), service active
within 60 s, public extip and both trimmed API lists in live args.

Bobby approved node2 Step 2 at 01:05 UTC Dec 10 (auditor YES 01:05).

## 2026-12-10 01:06 attempt 1: automatic rollback
The stored-config gate was an exact string match, so it rolled back when the release added the zero-valued
`zcuUpgradeCoinbase`. Node2 was healthy at 01:11 (50e5f657…, 4 peers, head 73618). The auditor confirmed
the field is expected and inert: geth rewrites the stored config in the running binary's own shape, and the
round trip was reproduced. The gate now accepts only baseline + that one zero field. The retry needs a
fresh Step 1 and a new yes from the auditor and Bobby.

## 2026-12-10 01:18 fresh Step 1: passed (head 73620, backup phase2-backup-20261210T011841Z); retry approval requested

## 2026-12-10 01:21 auditor YES: Step 2 retry on the 01:18:40 Step 1 (window closes 01:48 UTC); Bobby go-ahead pending

## 2026-12-10 01:22 Bobby approved node2 Step 2 retry

## 2026-12-10 01:22:46 Step 2 retry: DONE
Running 5549e78a…, 1.10.26-zcu-review2 / a73df008 / 20261129; config = baseline + zero zcuUpgradeCoinbase only; no cert options, extip 34.204.141.211, no nodiscover, APIs trimmed; same 4 peers; head 73622 0x6f916e50…56bbe matched rpc.zerochill.com. Rollback copy: phase2-backup-20261210T011841Z/geth.orig.
