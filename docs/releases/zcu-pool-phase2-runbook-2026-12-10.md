# Pool — Phase 2 runbook (preparation authorised by auditor 02:10 UTC 2026-12-10)

Pool = ip-172-31-83-232, public 100.51.160.163, service zcu-mainnet-geth.service, run as root.
Edits: remove --zcu.authkey; --nat extip -> 100.51.160.163; KEEP --nodiscover; both API lists -> eth,net,web3,txpool,scrypt
(only if Step 0 proves the adapter calls no admin_/debug_ method); mining flags untouched. Baseline 3b90e83a… -> geth.orig.
Rollback: Phase 1 wrapper + geth.orig, restart only the pool's ZCU, verify 3 peers and a newly mined block.
Never touched: stratum, adapter, pool API, other coins, database.

## Step 0 — read-only: live API lists and adapter method use (nothing changes)

```bash
bash <<'P2POOL_STEP0'
set -uo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
date -u
P=$(pgrep -u zcu -x geth); echo "geth pids: $P"
sha256sum /proc/$P/exe
echo '=== live args (one per line, filtered) ==='
tr '\0' '\n' < /proc/$P/cmdline | grep -nE -A1 -- '--(http|ws)\.api|--nat|--nodiscover|--zcu|--mine|--miner' | cut -c1-120
F=/opt/zcu-adapter/adapter-v6.py; sha256sum $F
echo '=== adapter source: RPC method names ==='
grep -noE '"(admin|debug|eth|net|web3|txpool|scrypt|miner|personal)_[A-Za-z]+"|'"'"'(admin|debug|eth|net|web3|txpool|scrypt|miner|personal)_[A-Za-z]+'"'" $F | sort -t: -k3 -u
echo "admin_/debug_ mentions in source: $(grep -cE 'admin_|debug_' $F)"
echo '=== adapter env method overrides ==='
grep -iE 'method|admin|debug' /etc/zcu-adapter-v6.env 2>/dev/null | sed -E 's/(PASS|SECRET|TOKEN|KEY)[A-Z_]*=.*/\1=<hidden>/I'
echo '=== adapter log: admin_/debug_ mentions (last 20000 lines) ==='
echo "count: $(tail -n 20000 /var/log/zcu-v6.log | grep -cE 'admin_|debug_')"
tail -n 5 /var/log/zcu-v6.log | cut -c1-160
echo 'P2POOL STEP0 DONE — nothing changed'
P2POOL_STEP0
```

### Step 0 results (02:14 and 02:15–02:17 UTC)
Live: 3b90e83a…, extip:172.31.83.232, --nodiscover, both API lists eth,net,web3,debug,txpool,admin,scrypt, authkey, mining flags.
Adapter 0b265eb1…559e names only eth_blockNumber; 0 admin_/debug_ in source, env or log. 120 s capture of every request to
127.0.0.1:8747: eth_getBlockByNumber 201, scrypt_createAuxBlock 6, eth_blockNumber 6, net_version 1, eth_chainId 1.
Stratum binary contains no admin_/debug_ strings. Conclusion: trimming admin and debug is safe; trim as authorised.

## Step 1 — fresh checks, backups, candidate wrapper (nothing live changes). Run as root.
```bash
bash <<'P2POOL_STEP1'
set -euo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/opt/zcu-mainnet/bin/geth; L=/opt/zcu-mainnet/bin/start-mainnet-geth.sh
S=/opt/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service; N=/opt/zcu-phase2/geth
H0=3b90e83aa2580ff7e6eef3c5ac245d345eb29e90fc4260feac06464d8e70e25c
H1=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
W=0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe
G(){ sudo -u zcu "$B" attach --exec "$1" "$S"; }
date -u
[ "$(sha256sum $B | awk '{print $1}')" = "$H0" ] || { echo 'STOP: live binary not Phase 1 original'; exit 1; }
[ "$(sha256sum $N | awk '{print $1}')" = "$H1" ] || { echo 'STOP: staged binary not 5549e78a'; exit 1; }
[ "$(systemctl is-active $U)" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(systemctl is-active zcu-adapter-v6.service)" = active ] || { echo 'STOP: adapter not active'; exit 1; }
mapfile -t P < <(pgrep -u zcu -x geth); [ "${#P[@]}" = 1 ] || { echo 'STOP: expected one zcu geth'; exit 1; }
! grep -q rootkey $L || { echo 'STOP: rootkey back in wrapper'; exit 1; }
command -v python3 >/dev/null || { echo 'STOP: python3 missing'; exit 1; }
[ "$(G 'eth.syncing')" = false ] || { echo 'STOP: syncing'; exit 1; }
[ "$(G 'eth.mining')" = true ] || { echo 'STOP: not mining'; exit 1; }
curl -s -m 5 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"scrypt_createAuxBlock\",\"params\":[\"$W\"]}" http://127.0.0.1:8747 | grep -q '"hash"' || { echo 'STOP: createAuxBlock not answering'; exit 1; }
SW=$(grep -h 'ZCU scrypt_createAuxBlock' /var/stratum/*.log 2>/dev/null | tail -1 | cut -c1-100); echo "stratum last ZCU work: ${SW:-NONE}"
[ -n "$SW" ] || { echo 'STOP: no stratum ZCU work line'; exit 1; }
AW=$(( $(date +%s) - $(stat -c %Y /var/log/zcu-v6.log) )); echo "adapter log age ${AW}s"; [ $AW -le 120 ] || { echo 'STOP: adapter log stale'; exit 1; }
D=/opt/zcu-mainnet/phase2-backup-$(date -u +%Y%m%dT%H%M%SZ); install -d -m 700 -o root -g root "$D"
cp -p $B "$D/geth.orig"; cp -p $L "$D/start-mainnet-geth.sh.orig"; systemctl cat $U > "$D/unit.orig"
stat -c '%U:%G %a' $B | tee "$D/binary.perms"
cp /proc/${P[0]}/cmdline "$D/cmdline.orig"
G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' > "$D/config.baseline"
G 'admin.peers.map(function(p){return p.id+" "+p.network.remoteAddress}).join("|")' | tr -d '"' | tr '|' '\n' | tee "$D/peers.baseline.full"
awk '{print $1}' "$D/peers.baseline.full" | sort > "$D/peers.baseline"
printf '%s\n' 5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864 50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b 7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69 | sort > "$D/peers.expected"
diff -u "$D/peers.expected" "$D/peers.baseline" || { echo 'STOP: the three peer ids changed'; exit 1; }
HEAD=$(G 'eth.blockNumber+" "+eth.getBlock("latest").hash' | tr -d '"'); echo "$HEAD" > "$D/head.baseline"
BN=${HEAD%% *}; BH=${HEAD#* }; HEX=$(printf '0x%x' "$BN")
for R in https://node-zcu.honest.money https://rpc.zerochill.com; do
  PUB=$(curl -fsS --max-time 15 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HEX\",false]}" "$R" | python3 -c 'import json,sys; b=json.load(sys.stdin).get("result") or {}; print(b.get("hash","MISSING"))')
  [ "$PUB" = "$BH" ] || { echo "STOP: $R disagrees at $BN ($PUB)"; exit 1; }; echo "$R agrees at $BN"
done
LM=$(G "(function(){for(var n=eth.blockNumber;n>eth.blockNumber-2000;n--){var b=eth.getBlock(n);if(b.miner.toLowerCase()=='$W')return n+' '+b.timestamp;}return 'none'})()" | tr -d '"')
echo "$LM" > "$D/lastmined.baseline"; echo "last block by pool wallet: $LM ($(date -u -d @${LM#* } 2>/dev/null))"
cat > "$D/edit.pl" <<'EDITPL'
local $/; $_=<STDIN>; my %n; my $M="\x01";
$n{authkey} = s/--zcu\.authkey(?:=|[ \t]+|[ \t]*\\?\n[ \t]*)[^\s\\]+/$M/g;
$n{api} = s/(--(?:http|ws)\.api(?:=|[ \t]+))eth,net,web3,debug,txpool,admin,scrypt(?![\w,])/${1}eth,net,web3,txpool,scrypt/g;
$n{nat} = s/(--nat(?:=|[ \t]+|[ \t]*\\?\n[ \t]*)["']?extip:)[0-9.]+/${1}100.51.160.163/g;
s/^[ \t]*$M[ \t]*\\?\n//mg; s/[ \t]*$M//g;
print; print STDERR join(" ", map {"$_=$n{$_}"} sort keys %n), "\n";
EDITPL
perl "$D/edit.pl" < "$D/start-mainnet-geth.sh.orig" > "$D/start-mainnet-geth.sh.new" 2>"$D/counts"
CN=$(cat "$D/counts"); echo "edits: $CN"
[ "$CN" = "api=2 authkey=1 nat=1" ] || { echo 'STOP: wrapper not as expected — send me this output'; exit 1; }
bash -n "$D/start-mainnet-geth.sh.new"
! grep -qE 'authkey|rootkey|admin|debug' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: cert/admin/debug still present'; exit 1; }
for f in --nodiscover extip:100.51.160.163 --mine --miner.threads '--miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe'; do grep -qF -- "$f" "$D/start-mainnet-geth.sh.new" || { echo "STOP: $f missing"; exit 1; }; done
sha256sum "$D"/geth.orig "$D"/start-mainnet-geth.sh.orig "$D"/unit.orig "$D"/start-mainnet-geth.sh.new | tee "$D/SHA256SUMS"
echo '=== Wrapper diff (authkey removed, extip public, admin+debug dropped from both API lists; nothing else) ==='
diff "$D/start-mainnet-geth.sh.orig" "$D/start-mainnet-geth.sh.new" || true
echo "Local/public head: $HEAD"
echo "$D" > /opt/zcu-mainnet/phase2-current
echo "P2 POOL STEP1 OK backup=$D — nothing live changed; send output, do not run Step 2 until approved"
P2POOL_STEP1
```

### Step 1 result — PASS 02:20:16 UTC
backup /opt/zcu-mainnet/phase2-backup-20261210T022016Z; head 73636 0xee87a9fe…c4bb agreed by node-zcu.honest.money and rpc.zerochill.com;
last pool-mined block 73636 at 02:18:17; peers by id = node2 34.204.141.211, node1 34.203.169.66, node3 52.54.211.140;
stratum ZCU work 02:20:13; adapter log 3 s old; edits api=2 authkey=1 nat=1 (single-line wrapper, one changed line);
wrapper orig 68dd9932…, new 14d74f30…. Step 2 window closes 02:50 UTC.

## Step 2 — atomic swap, restart only the pool's ZCU, gates (run as root, only after both yeses)
Rollback (Phase 1 wrapper + geth.orig, restart only zcu-mainnet-geth.service, verify 3 peers + pool-mined block):
service/IPC not up in 60 s, wrong hash/version/args, peers not back in 10 min, config beyond the exact rule, fatal.
HOLD (no rollback): mining/adapter/stratum not refreshed in 2 min, no block by 30 min with pipeline healthy at 15, peer disagreement.
```bash
bash <<'P2POOL_STEP2'
set -uo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/opt/zcu-mainnet/bin/geth; L=/opt/zcu-mainnet/bin/start-mainnet-geth.sh
S=/opt/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service; N=/opt/zcu-phase2/geth
H1=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
W=0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe; AL=/var/log/zcu-v6.log
G(){ sudo -u zcu "$B" attach --exec "$1" "$S" 2>/dev/null; }
AUX(){ curl -s -m 5 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"scrypt_createAuxBlock\",\"params\":[\"$W\"]}" http://127.0.0.1:8747 | grep -q '"hash"'; }
D=$(cat /opt/zcu-mainnet/phase2-current)
cmp -s $L "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: wrapper changed since Step 1'; exit 1; }
cmp -s $B "$D/geth.orig" || { echo 'STOP: binary changed since Step 1'; exit 1; }
[ "$(sha256sum $N | awk '{print $1}')" = "$H1" ] || { echo 'STOP: staged binary changed'; exit 1; }
age=$(( $(date +%s) - $(stat -c %Y "$D/peers.baseline") )); [ $age -le 1800 ] || { echo 'STOP: Step 1 older than 30 min; rerun Step 1'; exit 1; }
OWN=$(awk '{print $1}' "$D/binary.perms"); MOD=$(awk '{print $2}' "$D/binary.perms")
put_bin(){ cp "$1" "$B.swap" && chown "$OWN" "$B.swap" && chmod "$MOD" "$B.swap" && mv -f "$B.swap" "$B"; }
rollback(){ echo "ROLLBACK: $1"; put_bin "$D/geth.orig"; cat "$D/start-mainnet-geth.sh.orig" > "$L"; systemctl restart $U; sleep 30
  systemctl is-active $U; sha256sum /proc/$(pgrep -u zcu -x geth)/exe; ps -ww -u zcu -o args= | cut -c1-300
  echo 'after rollback: watch for 3 peers and a pool-mined block with the Phase 1 check'; exit 2; }
hold(){ echo "HOLD (no rollback): $1"; systemctl is-active zcu-adapter-v6.service; tail -n 10 "$AL" | cut -c1-160; exit 3; }
fatal(){ journalctl -u $U --since "$START" --no-pager | grep -iE 'fatal|panic' >/dev/null; }
put_bin "$N" || { echo 'STOP: could not place binary (nothing restarted)'; put_bin "$D/geth.orig"; exit 1; }
[ "$(sha256sum $B | awk '{print $1}')" = "$H1" ] || rollback 'placed binary hash wrong'
cat "$D/start-mainnet-geth.sh.new" > "$L"
echo "placed: $(sha256sum $B)  original kept: $D/geth.orig"
AL0=$(wc -l < "$AL"); START=$(date -u +'%Y-%m-%d %H:%M:%S UTC'); date -u; systemctl restart $U
act=0; for i in $(seq 1 12); do sleep 5; [ "$(systemctl is-active $U)" = active ] && [ -S $S ] && { act=1; break; }; done
[ $act = 1 ] || rollback 'service/IPC not up within 60 s'
mapfile -t P < <(pgrep -u zcu -x geth); [ "${#P[@]}" = 1 ] || rollback 'not exactly one zcu geth'
[ "$(sha256sum /proc/${P[0]}/exe | awk '{print $1}')" = "$H1" ] || rollback 'running hash not 5549e78a'
V=$(sudo -u zcu "$B" version); echo "$V" | grep -E 'Version|Git Commit'
echo "$V" | grep -q '1.10.26-zcu-review2' && echo "$V" | grep -q a73df008 || rollback 'version/commit wrong'
python3 - "$D/cmdline.orig" /proc/${P[0]}/cmdline <<'ARGCHK' || rollback 'live arguments differ from Phase 1 with the three approved edits'
import sys
r=lambda p:[a.decode() for a in open(p,'rb').read().split(b'\0') if a]
o,l=r(sys.argv[1]),r(sys.argv[2]); e=[]; skip=False; c={'authkey':0,'nat':0,'api':0}
for i,a in enumerate(o):
    if skip: skip=False; continue
    if a=='--zcu.authkey': c['authkey']+=1; skip=True; continue
    if a.startswith('--zcu.authkey='): c['authkey']+=1; continue
    if a=='eth,net,web3,debug,txpool,admin,scrypt' and i>0 and o[i-1] in ('--http.api','--ws.api'): c['api']+=1; e.append('eth,net,web3,txpool,scrypt'); continue
    if a.startswith('extip:'): c['nat']+=1; e.append('extip:100.51.160.163'); continue
    e.append(a)
ok=c=={'authkey':1,'nat':1,'api':2} and l==e and '--nodiscover' in l and '--mine' in l and '0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe' in l
sys.exit(0 if ok else 1)
ARGCHK
echo 'live arguments: Phase 1 minus authkey, extip public, admin+debug dropped, nodiscover and mining flags unchanged (token-exact)'
fatal && rollback 'fatal or panic after restart'
echo '=== Mining work, adapter, stratum (2 min) ==='
mw=0; for i in $(seq 1 24); do sleep 5
  M=$(G 'eth.mining'); NEW=$(tail -n +$((AL0+1)) "$AL" | grep -c 'POST / HTTP/1.1" 200' || true)
  SW=$(grep -h 'ZCU scrypt_createAuxBlock' /var/stratum/*.log 2>/dev/null | tail -1 | cut -c1-8)
  if [ "$M" = true ] && AUX && [ "$(systemctl is-active zcu-adapter-v6.service)" = active ] && [ "${NEW:-0}" -gt 0 ] && [[ "$SW" > "${START:11:8}" ]]; then mw=1; break; fi
done
echo "eth.mining=$M adapter=$(systemctl is-active zcu-adapter-v6.service) adapter_ok=$NEW stratum_last=$SW"
tail -n +$((AL0+1)) "$AL" | grep -E 'DISARM|RE-ARMED' | cut -c1-160 || true
ok=0; for i in $(seq 1 60); do
  fatal && rollback 'fatal or panic while waiting for peers'
  G 'admin.peers.map(function(p){return p.id}).sort().join(" ")' | tr -d '"' | tr ' ' '\n' | grep . > /tmp/p2pool-peers || true
  diff -q /tmp/p2pool-peers "$D/peers.baseline" >/dev/null 2>&1 && { ok=1; break; }; sleep 10; done
[ $ok = 1 ] || { cat /tmp/p2pool-peers; rollback 'the same 3 peer ids did not return within 10 min'; }
C=$(G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)')
python3 - "$(cat "$D/config.baseline")" "$C" <<'CFGCHK' || { echo "config now: $C"; rollback 'chain config changed beyond the one allowed zero field'; }
import json,sys
b=json.loads(json.loads(sys.argv[1])); n=json.loads(json.loads(sys.argv[2]))
if 'zcuUpgradeCoinbase' in b: sys.exit(1)
if n.get('zcuUpgradeCoinbase')!='0x'+'0'*40: sys.exit(1)
n.pop('zcuUpgradeCoinbase'); sys.exit(0 if n==b else 1)
CFGCHK
echo 'config: baseline + zcuUpgradeCoinbase=0x0…0 only (auditor-approved exact rule)'
echo '=== Restored peers ==='; cat /tmp/p2pool-peers
[ $mw = 1 ] || hold 'mining work / adapter / stratum did not refresh within 2 minutes'
b0=$(cut -d' ' -f1 "$D/head.baseline"); T0=$(date +%s); echo "Baseline head $b0; waiting for a pool-mined block (15 min check, 30 min limit)..."
nb=0; soft=0; while [ $(( $(date +%s) - T0 )) -lt 1800 ]; do
  fatal && rollback 'fatal or panic while waiting for a block'
  F=$(G "(function(){for(var n=$b0+1;n<=eth.blockNumber;n++){if(eth.getBlock(n).miner.toLowerCase()=='$W')return n;}return 0})()")
  [ "${F:-0}" -gt 0 ] && { nb=1; break; }
  if [ $soft = 0 ] && [ $(( $(date +%s) - T0 )) -ge 900 ]; then soft=1; echo '15-min check:'
    AUX || hold 'createAuxBlock not answering at 15 min'
    [ "$(systemctl is-active zcu-adapter-v6.service)" = active ] || hold 'adapter not active at 15 min'
    grep -h 'ZCU scrypt_createAuxBlock' /var/stratum/*.log | tail -1 | cut -c1-80; echo 'pipeline healthy; continuing to 30 min'; fi
  sleep 10; done
[ $nb = 1 ] || hold 'no pool-mined block within 30 minutes'
LH=$(G "eth.getBlock($F).hash" | tr -d '"'); echo "pool-mined block: $F $LH (miner $W)"
sleep 20; HEX=$(printf '0x%x' $F)
for R in https://node-zcu.honest.money https://rpc.zerochill.com; do
  PH=$(curl -fsS --max-time 15 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HEX\",false]}" $R | python3 -c 'import json,sys; b=json.load(sys.stdin).get("result") or {}; print(b.get("hash","MISSING"))')
  echo "$R block $F: $PH"; [ "$PH" = "$LH" ] || hold "$R disagrees on block $F"; done
echo '=== node2 (5086a904…) sees it: peer head ==='
N2=$(G "(function(){var p=admin.peers.filter(function(x){return x.id.indexOf('5086a904')==0})[0];var h=p.protocols.eth.head;var b=eth.getBlock(h);return b?b.number:'unknown '+h})()" | tr -d '"'); echo "node2 head block: $N2"
[[ "$N2" =~ ^[0-9]+$ ]] && [ "$N2" -ge "$F" ] || hold "node2 head not at or past $F"
fatal && rollback 'fatal or panic at final check'
echo "Process: $(tr '\0' ' ' < /proc/${P[0]}/cmdline | cut -c1-900)"
tail -n 3 "$AL" | cut -c1-160
echo "P2 POOL STEP2 DONE — Phase 2 passed on the pool; mined block $F $LH; send all output"
P2POOL_STEP2
```

Auditor YES 02:23 UTC — pool Step 2 only, on 02:20:16 Step 1, valid until 02:50 UTC; gates accepted as written. Owner yes pending.
Owner (Bobby) YES 02:24 UTC, present as pool operator.

Step 2 DONE 02:25:26 UTC; pool-mined block 73637 0x548e2411… matched both public nodes; node2 head 73638. Phase 2 complete on all five.
