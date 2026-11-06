#!/usr/bin/env bash
# ISK pool: hand the pool's ISK node any payments the rest of the network is
# waiting on but the pool never heard about (e.g. it restarted after they were
# announced). Only calls sendrawtransaction — which accepts a payment only if it
# is valid — plus read-only checks. Never restarts anything; stratum untouched.
set -uo pipefail
API="https://mempool.iskandercoin.com/api"
CLI=(sudo -H -u ubuntu /home/ubuntu/Fork-Upgrade/binaries/isk/iskander-cli -conf=/home/ubuntu/.iskander/iskander.conf -datadir=/home/ubuntu/.iskander)
"${CLI[@]}" getblockcount >/dev/null 2>&1 || { echo "STOP: cannot reach the pool's ISK node. Nothing changed."; exit 1; }
echo "Pool ISK height: $("${CLI[@]}" getblockcount)   peers: $("${CLI[@]}" getconnectioncount)"
echo "Pool ISK mempool before: $("${CLI[@]}" getmempoolinfo | grep -m1 '"size"')"
IDS="$(curl -fsS --max-time 20 "$API/mempool/txids" | tr -d '[]" ' | tr ',' ' ')"
[ -n "$IDS" ] || { echo "Network has nothing waiting. Nothing to do."; exit 0; }
for id in $IDS; do
  [[ "$id" =~ ^[0-9a-f]{64}$ ]] || continue
  if "${CLI[@]}" getmempoolentry "$id" >/dev/null 2>&1; then
    echo "$id  already known to pool"; continue
  fi
  HEX="$(curl -fsS --max-time 20 "$API/tx/$id/hex")"
  OUT="$("${CLI[@]}" sendrawtransaction "$HEX" 2>&1)"
  if [ "$OUT" = "$id" ]; then echo "$id  HANDED TO POOL"; else echo "$id  pool refused: $OUT"; fi
done
echo "Pool ISK mempool after:  $("${CLI[@]}" getmempoolinfo | grep -m1 '"size"')"
echo "Done. Next pool block should include them."
