# Pool — Phase 1 restart runbook (auditor approved 2026-12-09)

Auditor approval: **pool node Phase 1 only** (22:24 UTC). Bobby approved this pool-only window, present as operator, at 22:31 UTC on 2026-12-09.
Not authorized: Phase 2, certificate deletion, binary swap, firewall change, public P2P, economics, `geth init`,
systemd reload, or restarting stratum, `zcu-adapter-v6.service`, yiimp-api, other coins or the database.

Adapter (read-only review 22:25–22:28 UTC): self-disarms after 5 consecutive geth failures and **re-arms
automatically on the next successful geth call** (`note_ok`, "ZCU RE-ARMED"); Restart=always. A disarm during
the restart is expected and is not a failure. Bobby confirmed this is the pool-health safety check.

Run on the pool as root (`sudo -i`): Step 1, then Step 2 within 30 minutes.

## Step 1 — fresh checks, root-only backups and candidate wrapper (nothing live changes)

```bash
bash <<'POOL_STEP1'
set -euo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/opt/zcu-mainnet/bin/geth; L=/opt/zcu-mainnet/bin/start-mainnet-geth.sh
S=/opt/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service
H=3b90e83aa2580ff7e6eef3c5ac245d345eb29e90fc4260feac06464d8e70e25c
G(){ sudo -u zcu "$B" attach --exec "$1" "$S"; }
date -u
[ "$(sha256sum "$B" | awk '{print $1}')" = "$H" ] || { echo 'STOP: binary changed'; exit 1; }
[ "$(systemctl is-active "$U")" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(systemctl is-active zcu-adapter-v6.service)" = active ] || { echo 'STOP: adapter not active'; exit 1; }
mapfile -t P < <(pgrep -u zcu -x geth)
[ "${#P[@]}" = 1 ] || { echo 'STOP: expected exactly one zcu geth'; exit 1; }
A=$(tr '\0' ' ' < "/proc/${P[0]}/cmdline")
for f in --zcu.rootkey --zcu.authkey --mine --miner.threads '--miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe'; do
  case "$A" in *"$f"*) ;; *) echo "STOP: $f missing before Phase 1"; exit 1;; esac; done
[ "$(grep -cF -- '--zcu.rootkey' "$L")" = 1 ] || { echo 'STOP: rootkey wrapper entry changed'; exit 1; }
[ -z "$(systemctl show "$U" -p DropInPaths --value)" ] || { echo 'STOP: unexpected unit drop-in'; exit 1; }
[ "$(G 'eth.syncing')" = false ] || { echo 'STOP: syncing'; exit 1; }
[ "$(G 'eth.mining')" = true ] || { echo 'STOP: not mining'; exit 1; }
V=$(G 'admin.nodeInfo.name' | tr -d '"')
[ "$V" = 'Geth/v1.10.26-stable/linux-amd64/go1.21.13' ] || { echo "STOP: client changed: $V"; exit 1; }
D=/opt/zcu-mainnet/phase1-backup-$(date -u +%Y%m%dT%H%M%SZ)
install -d -m 700 -o root -g root "$D"
cp -p "$B" "$D/geth.orig"; cp -p "$L" "$D/start-mainnet-geth.sh.orig"
cp -p /etc/systemd/system/$U "$D/$U.orig"; systemctl --no-pager cat "$U" > "$D/unit.cat"
G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' > "$D/config.baseline"
[ "$(G 'admin.nodeInfo.protocols.eth.config.chainId')" = 90031273 ] || { echo 'STOP: chain ID changed'; exit 1; }
[ "$(G 'admin.nodeInfo.protocols.eth.config.scrypt.requiredCoinbaseAddress' | tr -d '"')" = 0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe ] || { echo 'STOP: payout changed'; exit 1; }
[ "$(G 'typeof admin.nodeInfo.protocols.eth.config.zcuUpgrade' | tr -d '"')" = undefined ] || { echo 'STOP: economics upgrade configured'; exit 1; }
G 'admin.peers.map(function(p){return p.id+" "+p.network.inbound+" "+p.network.remoteAddress}).join("|")' | tr -d '"' | tr '|' '\n' > "$D/peers.baseline.full"
awk '{print $1}' "$D/peers.baseline.full" | sort > "$D/peers.baseline"
printf '%s\n' 5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864 50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b 7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69 | sort > "$D/peers.expected"
diff -u "$D/peers.expected" "$D/peers.baseline" || { echo 'STOP: peer identities changed'; exit 1; }
HEAD=$(G 'eth.blockNumber+" "+eth.getBlock("latest").hash' | tr -d '"'); echo "$HEAD" > "$D/head.baseline"
BN=${HEAD%% *}; BH=${HEAD#* }; HEX=$(printf '0x%x' "$BN")
for R in https://node-zcu.honest.money https://rpc.zerochill.com; do
  PUB=$(curl -fsS --max-time 15 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HEX\",false]}" "$R" | python3 -c 'import json,sys; b=json.load(sys.stdin).get("result") or {}; print((str(int(b["number"],16))+" "+b["hash"]) if b else "MISSING")')
  [ "$PUB" = "$BN $BH" ] || { echo "STOP: $R mismatch local=$HEAD public=$PUB"; exit 1; }
done
sed -E 's#--zcu\.rootkey[[:space:]]+[^[:space:]]+##' "$D/start-mainnet-geth.sh.orig" > "$D/start-mainnet-geth.sh.new"
bash -n "$D/start-mainnet-geth.sh.new"
! grep -qF -- '--zcu.rootkey' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: rootkey still present'; exit 1; }
for f in --zcu.authkey --mine --miner.threads --miner.etherbase; do grep -qF -- "$f" "$D/start-mainnet-geth.sh.new" || { echo "STOP: $f lost"; exit 1; }; done
sha256sum "$D"/geth.orig "$D"/start-mainnet-geth.sh.orig "$D/$U.orig" "$D"/unit.cat "$D"/start-mainnet-geth.sh.new > "$D/SHA256SUMS"
echo '=== Wrapper diff (must remove only rootkey and its path) ==='
diff <(tr -s ' ' '\n' < "$D/start-mainnet-geth.sh.orig") <(tr -s ' ' '\n' < "$D/start-mainnet-geth.sh.new") || true
cat "$D/SHA256SUMS"; echo "Local/public head: $HEAD"; cat "$D/peers.baseline.full"
echo "$D" > /opt/zcu-mainnet/phase1-current
echo "POOL STEP1 OK backup=$D — nothing live changed; run Step 2 within 30 min"
POOL_STEP1
```

## Step 2 — apply, restart only the pool's ZCU, verify

Rollback (restore wrapper, restart only `zcu-mainnet-geth.service`) on: service/IPC not up in 60 s, wrong
process/args/hash, peers not back in 10 min, config changed, fatal/panic. **No rollback** for adapter or block
timing: those HOLD and report (exit 3), per the auditor.

```bash
bash <<'POOL_STEP2'
set -uo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
[ "$(id -u)" = 0 ] || { echo 'STOP: run as root'; exit 1; }
B=/opt/zcu-mainnet/bin/geth; L=/opt/zcu-mainnet/bin/start-mainnet-geth.sh
S=/opt/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service
H=3b90e83aa2580ff7e6eef3c5ac245d345eb29e90fc4260feac06464d8e70e25c
W=0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe; AL=/var/log/zcu-v6.log
G(){ sudo -u zcu "$B" attach --exec "$1" "$S" 2>/dev/null; }
D=$(cat /opt/zcu-mainnet/phase1-current)
cmp -s "$L" "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: wrapper changed since Step 1'; exit 1; }
age=$(( $(date +%s) - $(stat -c %Y "$D/peers.baseline") ))
[ "$age" -le 1800 ] || { echo 'STOP: Step 1 older than 30 min; rerun Step 1'; exit 1; }
rollback(){ echo "ROLLBACK: $1"; cat "$D/start-mainnet-geth.sh.orig" > "$L"; systemctl restart "$U"; sleep 20; systemctl is-active "$U"; ps -ww -u zcu -o user=,pid=,args= | cut -c1-200; exit 2; }
hold(){ echo "HOLD (no rollback): $1"; systemctl is-active zcu-adapter-v6.service; tail -n 20 "$AL" | cut -c1-200; exit 3; }
fatal_check(){ journalctl -u "$U" --since "$START" --no-pager | grep -iE 'fatal|panic' >/dev/null; }
AL0=$(wc -l < "$AL")
cat "$D/start-mainnet-geth.sh.new" > "$L"
START=$(date -u +'%Y-%m-%d %H:%M:%S UTC'); date -u; systemctl restart "$U"
active=0
for i in $(seq 1 12); do [ "$(systemctl is-active "$U")" = active ] && [ -S "$S" ] && { active=1; break; }; sleep 5; done
[ "$active" = 1 ] || rollback 'service not active with IPC within 60 seconds'
mapfile -t P < <(pgrep -u zcu -x geth)
[ "${#P[@]}" = 1 ] || rollback 'not exactly one zcu geth'
[ "$(sha256sum "/proc/${P[0]}/exe" | awk '{print $1}')" = "$H" ] || rollback 'running executable hash differs'
A=$(tr '\0' ' ' < "/proc/${P[0]}/cmdline")
case "$A" in *--zcu.rootkey*) rollback 'rootkey still in process';; esac
for f in --zcu.authkey --mine --miner.threads '--miner.etherbase 0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe'; do
  case "$A" in *"$f"*) ;; *) rollback "$f missing from process";; esac; done
fatal_check && rollback 'fatal or panic message after restart'
echo '=== Mining work and adapter (2 min) ==='
aux=0
for i in $(seq 1 24); do
  M=$(G 'eth.mining'); R=$(curl -s -m 5 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"scrypt_createAuxBlock\",\"params\":[\"$W\"]}" http://127.0.0.1:8747)
  NEW=$(tail -n +$((AL0+1)) "$AL" | grep -c 'POST / HTTP/1.1" 200' || true)
  if [ "$M" = true ] && printf '%s' "$R" | grep -q '"hash"' && [ "$(systemctl is-active zcu-adapter-v6.service)" = active ] && [ "$NEW" -gt 0 ]; then aux=1; break; fi
  sleep 5
done
echo "eth.mining=$M adapter=$(systemctl is-active zcu-adapter-v6.service) new_adapter_ok_requests=$NEW"
tail -n +$((AL0+1)) "$AL" | grep -E 'DISARM|RE-ARMED' | cut -c1-160 || true
[ "$aux" = 1 ] || hold 'mining work / adapter did not recover within 2 minutes'
ok=0
for i in $(seq 1 60); do
  fatal_check && rollback 'fatal or panic while waiting for peers'
  G 'admin.peers.map(function(p){return p.id}).sort().join(" ")' | tr -d '"' | tr ' ' '\n' > /tmp/pool-p1-peers || true
  diff -q /tmp/pool-p1-peers "$D/peers.baseline" >/dev/null 2>&1 && { ok=1; break; }
  sleep 10
done
[ "$ok" = 1 ] || { cat /tmp/pool-p1-peers; rollback 'the same 3 peer IDs did not return within 10 min'; }
[ "$(G 'JSON.stringify(admin.nodeInfo.protocols.eth.config)')" = "$(cat "$D/config.baseline")" ] || rollback 'stored chain config changed'
echo '=== Restored peers ==='; cat /tmp/pool-p1-peers
b0=$(cut -d' ' -f1 "$D/head.baseline"); T0=$(date +%s); echo "Baseline head $b0; waiting for a mined block (15 min soft, 30 min hard)..."
new=0; soft=0
while [ $(( $(date +%s) - T0 )) -lt 1800 ]; do
  fatal_check && rollback 'fatal or panic while waiting for a block'
  h=$(G 'eth.blockNumber') || h=0
  if [ "${h:-0}" -gt "$b0" ]; then new=1; break; fi
  if [ "$soft" = 0 ] && [ $(( $(date +%s) - T0 )) -ge 900 ]; then
    soft=1; echo '15-min soft check:'
    curl -s -m 5 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"scrypt_createAuxBlock\",\"params\":[\"$W\"]}" http://127.0.0.1:8747 | grep -q '"hash"' || hold 'createAuxBlock not answering at 15 min'
    [ "$(systemctl is-active zcu-adapter-v6.service)" = active ] || hold 'adapter not active at 15 min'
    sudo grep -h 'ZCU scrypt_createAuxBlock' /var/stratum/*.log 2>/dev/null | tail -1 | cut -c1-80
    tail -n 3 "$AL" | cut -c1-160; echo 'pipeline healthy; continuing to 30 min'
  fi
  sleep 10
done
[ "$new" = 1 ] || hold 'no new block within 30 minutes (pipeline was healthy at 15 min)'
BN=$(G 'eth.blockNumber'); for n in $(seq $((b0+1)) "$BN"); do echo "$n $(G "eth.getBlock($n).hash+\" \"+eth.getBlock($n).miner" | tr -d '"')"; done
MINER=$(G "eth.getBlock($((b0+1))).miner" | tr -d '"'); [ "$MINER" = "$W" ] || hold "first new block miner $MINER"
N1=$((b0+1)); HEX=$(printf '0x%x' "$N1"); LH=$(G "eth.getBlock($N1).hash" | tr -d '"')
sleep 15
for R in https://node-zcu.honest.money https://rpc.zerochill.com; do
  PH=$(curl -fsS --max-time 15 -H 'Content-Type: application/json' --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$HEX\",false]}" "$R" | python3 -c 'import json,sys; b=json.load(sys.stdin).get("result") or {}; print(b.get("hash","MISSING"))')
  echo "$R block $N1: $PH"; [ "$PH" = "$LH" ] || hold "$R disagrees on block $N1"
done
fatal_check && rollback 'fatal or panic at final check'
sha256sum "/proc/${P[0]}/exe"; ss -tn state established '( sport = :31347 or dport = :31347 )'
tail -n 5 "$AL" | cut -c1-160
echo "POOL STEP2 DONE — Phase 1 passed; mined block $N1 $LH; paste all output for auditor review"
POOL_STEP2
```
