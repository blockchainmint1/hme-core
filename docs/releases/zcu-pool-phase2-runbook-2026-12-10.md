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
