#!/usr/bin/env bash
# Install reporting only; never swap binaries or restart mining.
set -euo pipefail
umask 077
BASE=https://core.honest.money
KEY=ip-172-31-83-232
BIN=/home/ubuntu/Fork-Upgrade/binaries/txc
DATA=/home/ubuntu/.texitcoin
[ "$(id -u)" -eq 0 ] && [ "$(hostname)" = "$KEY" ] || { echo 'STOP: run with sudo on the pool.'; exit 1; }
[ -x "$BIN/texitcoin-cli" ] && [ -x "$BIN/texitcoind" ] && [ -f "$DATA/texitcoin.conf" ] || { echo 'STOP: expected TXC paths missing.'; exit 1; }
WORK=$(mktemp -d /tmp/txc-pool-enroll.XXXXXX)
trap 'rm -rf "$WORK"' EXIT
curl -fsSL "$BASE/install/node-agent.sh" -o "$WORK/agent.sh"
read -rsp 'Pool reporting key (hidden): ' TOKEN </dev/tty; echo
export TOKEN
python3 - "$KEY" "$WORK/body.json" <<'PY'
import json, os, sys
token = os.environ['TOKEN'].strip()
if len(token) < 32:
    raise SystemExit('STOP: reporting key too short')
with open(sys.argv[2], 'w') as f:
    json.dump({'node_key': sys.argv[1], 'asset': 'TXC', 'token': token}, f)
PY
CODE=$(curl -sS -o "$WORK/response" -w '%{http_code}' -H 'content-type: application/json' --data-binary @"$WORK/body.json" "$BASE/api/public/hooks/node-enroll")
[ "$CODE" = 200 ] || { echo "STOP: enrollment rejected (HTTP $CODE); reporter not installed."; exit 1; }
printf '%s\n' "$TOKEN" > /etc/hme-node-report.token
chown root:root /etc/hme-node-report.token
chmod 600 /etc/hme-node-report.token
unset TOKEN
env NODE_KEY="$KEY" NODE_NAME='TXC pool' ASSET=TXC NODE_CLI="$BIN/texitcoin-cli" NODE_DAEMON="$BIN/texitcoind" TXC_CONF="$DATA/texitcoin.conf" TXC_DATADIR="$DATA" bash "$WORK/agent.sh" install
echo 'POOL REPORTING INSTALLED. No mining processes restarted.'