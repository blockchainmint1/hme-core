#!/usr/bin/env bash
# Enroll TXC node2 for authenticated 15-minute reports.
# Read-only for the node: never restarts texitcoind, never touches wallets.
set -euo pipefail
NODE_KEY="ip-172-31-29-202"
BASE="https://core.honest.money"
[ "$(id -u)" -eq 0 ] || { echo "STOP: run with sudo."; exit 1; }
command -v jq >/dev/null || apt-get install -y jq >/dev/null
read -rsp "Paste the node2 reporting key (hidden), then Enter: " TOKEN </dev/tty; echo
TOKEN="$(printf '%s' "$TOKEN" | tr -d '[:space:]')"
[ "${#TOKEN}" -ge 32 ] || { echo "STOP: key looks too short. Nothing changed."; exit 1; }
BODY="$(jq -nc --arg k "$NODE_KEY" --arg t "$TOKEN" '{node_key:$k,asset:"TXC",token:$t}')"
CODE="$(curl -sS -o /tmp/hme-enroll.out -w '%{http_code}' -H 'content-type: application/json' \
  -d "$BODY" "$BASE/api/public/hooks/node-enroll" || true)"
if [ "$CODE" != "200" ]; then
  echo "STOP: enrollment rejected (HTTP $CODE). Nothing installed. Send this line to the chat."
  rm -f /tmp/hme-enroll.out; exit 1
fi
rm -f /tmp/hme-enroll.out
umask 077
printf '%s\n' "$TOKEN" > /etc/hme-node-report.token
chown root:root /etc/hme-node-report.token; chmod 600 /etc/hme-node-report.token
unset TOKEN BODY
echo "Enrolled. Installing the 15-minute reporter..."
curl -fsSL "$BASE/install/node-agent.sh" -o /tmp/hme-node-agent.sh
NODE_KEY="$NODE_KEY" NODE_NAME="TXC node2" ASSET=TXC NODE_SERVICE=texitcoind.service \
  bash /tmp/hme-node-agent.sh install
rm -f /tmp/hme-node-agent.sh
echo "NODE2 REPORTING INSTALLED."
