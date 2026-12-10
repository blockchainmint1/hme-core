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
