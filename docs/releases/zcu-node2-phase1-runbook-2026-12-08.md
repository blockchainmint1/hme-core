# Node2 — Phase 1 restart runbook (approved 2026-12-08)

Approved by Bobby 13:45 UTC 2026-12-08 for **node2 only**, under the auditor's
conditions. Not authorized: any other host, Phase 2, certificate deletion, binary
swap, firewall change, public P2P, economics change, `geth init`, systemd reload.

Run on node2 (`ip-10-7-16-154`) as `ubuntu`, in order. Paste each step's full
output back before the next step. Step 2 must start within 30 minutes of Step 1.

Dec 9 correction: geth prints embedded newlines as literal `\n`, so the original
peer collector incorrectly counted four IDs as one line. Both collectors now
join with spaces and translate spaces into real newlines. The four-peer gate and
exact before/after identity comparison remain unchanged. Rerun Step 1; do not use
an earlier `phase1-current` pointer after a failed Step 1. No live restart has
been verified. Regression cases cover four peers, three peers and identity changes.

Dec 9 second correction: checksum inputs are explicit filenames, not wildcards
expanded by the unprivileged caller outside the root-only backup directory.
The saved head is also unquoted before Step 2's numeric block comparison.

## Step 1 — fresh checks, backups, candidate launcher (changes nothing live)

```bash
bash <<'STEP1'
set -euo pipefail
[ "$(hostname -s)" = ip-10-7-16-154 ] || { echo 'STOP: node2 only'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service
H=50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
R='--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem'
date -u
[ "$(sudo sha256sum $B | awk '{print $1}')" = "$H" ] || { echo 'STOP: binary changed'; exit 1; }
[ "$(systemctl is-active $U)" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(pgrep -cx geth)" = 1 ] || { echo 'STOP: not exactly one geth'; exit 1; }
[ "$(sudo grep -cF -- "$R" $L)" = 1 ] || { echo 'STOP: rootkey line not as inventoried'; exit 1; }
sudo grep -qF -- '--zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem' $L || { echo 'STOP: authkey missing'; exit 1; }
SY=$(curl -fsS --max-time 10 -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"eth_syncing","params":[]}' http://127.0.0.1:8747)
echo "$SY" | grep -q '"result":false' || { echo "STOP: syncing $SY"; exit 1; }
D=/mnt/data/zcu-mainnet/phase1-backup-$(date -u +%Y%m%dT%H%M%SZ)
sudo install -d -m 700 -o root -g root "$D"
sudo cp -p $B "$D/geth.orig"; sudo cp -p $L "$D/start-mainnet-geth.sh.orig"
sudo systemctl cat $U | sudo tee "$D/unit.orig" >/dev/null
sudo stat -c '%U:%G %a' $L | sudo tee "$D/launcher.perms" >/dev/null
sudo "$B" attach --exec 'admin.peers.map(function(p){return p.id}).sort().join(" ")' "$S" | tr -d '"' | tr ' ' '\n' | sudo tee "$D/peers.baseline"
sudo "$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S" | sudo tee "$D/config.baseline"
sudo "$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' "$S" | tr -d '"' | sudo tee "$D/head.baseline"
[ "$(sudo grep -c . "$D/peers.baseline")" = 4 ] || { echo 'STOP: not 4 peers'; exit 1; }
sudo sed "s#[[:space:]]*--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem##" "$D/start-mainnet-geth.sh.orig" | sudo tee "$D/start-mainnet-geth.sh.new" >/dev/null
sudo bash -n "$D/start-mainnet-geth.sh.new"
! sudo grep -q rootkey "$D/start-mainnet-geth.sh.new" || { echo 'STOP: rootkey still present'; exit 1; }
sudo grep -qF -- '--zcu.authkey' "$D/start-mainnet-geth.sh.new" || { echo 'STOP: authkey lost'; exit 1; }
sudo sha256sum "$D/geth.orig" "$D/start-mainnet-geth.sh.orig" "$D/unit.orig" "$D/start-mainnet-geth.sh.new" | sudo tee "$D/SHA256SUMS"
[ "$(sudo sha256sum "$D/geth.orig" | awk '{print $1}')" = "$H" ] || { echo 'STOP: backup bad'; exit 1; }
echo '=== Launcher diff (must remove only rootkey) ==='
sudo diff "$D/start-mainnet-geth.sh.orig" "$D/start-mainnet-geth.sh.new" || true
echo "$D" | sudo tee /mnt/data/zcu-mainnet/phase1-current >/dev/null
echo "STEP1 OK  backup=$D  — nothing live changed"
STEP1
```

Also check rpc.zerochill.com's head at the same time; node2 must be within 2 blocks.

## Step 2 — apply and restart node2's ZCU service only (auto-rollback)

```bash
bash <<'STEP2'
set -uo pipefail
[ "$(hostname -s)" = ip-10-7-16-154 ] || { echo 'STOP: node2 only'; exit 1; }
B=/mnt/data/zcu-mainnet/bin/geth; L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc; U=zcu-mainnet-geth.service
D=$(sudo cat /mnt/data/zcu-mainnet/phase1-current)
sudo cmp -s $L "$D/start-mainnet-geth.sh.orig" || { echo 'STOP: launcher changed since Step 1'; exit 1; }
age=$(( $(date +%s) - $(sudo stat -c %Y "$D/peers.baseline") ))
[ $age -le 1800 ] || { echo 'STOP: Step 1 older than 30 min; rerun Step 1'; exit 1; }
rollback(){ echo "ROLLBACK: $1"; sudo sh -c "cat '$D/start-mainnet-geth.sh.orig' > '$L'"; sudo systemctl restart $U; sleep 20; systemctl is-active $U; sudo ps -ww -C geth -o args; exit 2; }
sudo sh -c "cat '$D/start-mainnet-geth.sh.new' > '$L'"   # in place: keeps owner/permissions
date -u; sudo systemctl restart $U
ok=0
for i in $(seq 1 30); do sleep 10
  sudo test -S $S || continue
  sudo "$B" attach --exec 'admin.peers.map(function(p){return p.id}).sort().join(" ")' $S 2>/dev/null | tr -d '"' | tr ' ' '\n' > /tmp/p1peers || continue
  if sudo diff -q /tmp/p1peers "$D/peers.baseline" >/dev/null; then ok=1; break; fi
done
[ "$(systemctl is-active $U)" = active ] || rollback 'service not active'
[ "$(pgrep -cx geth)" = 1 ] || rollback 'not exactly one geth'
A=$(sudo ps -ww -C geth -o args=)
echo "$A" | grep -q rootkey && rollback 'rootkey still in process'
echo "$A" | grep -q -- '--zcu.authkey' || rollback 'authkey missing from process'
[ $ok = 1 ] || { cat /tmp/p1peers; rollback 'the same 4 peers did not return within 5 min'; }
C=$(sudo "$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' $S)
[ "$C" = "$(sudo cat "$D/config.baseline")" ] || rollback 'chain config changed'
sudo journalctl -u $U --since '-6 min' --no-pager | grep -iE 'fatal|panic|crit' && rollback 'fatal messages'
echo "Process: $A"; echo "Peers restored:"; cat /tmp/p1peers
b0=$(sudo cut -d' ' -f1 "$D/head.baseline"); echo "Baseline head $b0; waiting up to 15 min for a new block..."
for i in $(seq 1 90); do h=$(sudo "$B" attach --exec 'eth.blockNumber' $S); [ "$h" -gt "$b0" ] && break; sleep 10; done
sudo "$B" attach --exec 'eth.blockNumber+" "+eth.getBlock("latest").hash' $S
echo 'STEP2 DONE — paste all output; compare this hash with rpc.zerochill.com at the same height'
STEP2
```

If no new block appears in 15 minutes it is **not** automatic failure, but node2 is not
signed off and nothing else proceeds until propagation is shown.

## Manual rollback (only if asked)

```bash
D=$(sudo cat /mnt/data/zcu-mainnet/phase1-current)
sudo sh -c "cat '$D/start-mainnet-geth.sh.orig' > /mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh"
sudo systemctl restart zcu-mainnet-geth.service; sleep 30
sudo ps -ww -C geth -o args
```

Never force-kill, touch chain data, delete certificates, or restart stratum/other coins.
