#!/usr/bin/env bash
# TXC node: upgrade to v0.26.2 (if needed) then enroll authenticated reports.
# Usage:  sudo NODE_KEY=<key> NODE_NAME="<name>" bash txc-node-upgrade-enroll.sh
# Picks the verified public zip for this box's Ubuntu (22.04 or 24.04), uses a
# normal restart (automatic recount, no -startclean), keeps rollback copies.
# Never touches wallets, config, stratum or other daemons. Not for the pool box.
set -euo pipefail
BASE="https://core.honest.money"
REL="https://github.com/blockchainmint1/texitcoin/releases/download/v0.26.2"
[ "$(id -u)" -eq 0 ] || { echo "STOP: run with sudo."; exit 1; }
[[ "${NODE_KEY:-}" =~ ^[a-z0-9][a-z0-9.-]{1,119}$ ]] || { echo "STOP: NODE_KEY missing."; exit 1; }
[ "$NODE_KEY" = "$(hostname)" ] || { echo "STOP: this box is $(hostname), not $NODE_KEY. Nothing changed."; exit 1; }
. /etc/os-release
case "$VERSION_ID" in
  22.04) ZIP="txc-amd-ubuntu22-v0.26.2.zip"; SHA="5d46121e2b5464ab04cca52d9598e07bf2ed21da0aee192bf871b6f6efed7fc9" ;;
  24.04) ZIP="txc-amd-ubuntu24-v0.26.2.zip"; SHA="2877455c2f56c6298a4008d2c54a1273237ff9f757f764816ebf316311737b30" ;;
  *) echo "STOP: Ubuntu $VERSION_ID is not supported. Nothing changed."; exit 1 ;;
esac
pgrep -x stratum >/dev/null && { echo "STOP: this looks like the pool box. Nothing changed."; exit 1; }
command -v jq >/dev/null || apt-get install -y jq >/dev/null
command -v unzip >/dev/null || apt-get install -y unzip >/dev/null
echo "== Step 1 of 2: upgrade (Ubuntu $VERSION_ID) =="
curl -fsSL "$BASE/install/txc-stm-fix-upgrade.sh" -o /tmp/hme-txc-upgrade.sh
ZIP_URL="$REL/$ZIP" ZIP_SHA256="$SHA" NO_STARTCLEAN=1 bash /tmp/hme-txc-upgrade.sh || { echo "STOP: upgrade step failed (see above). Send this to the chat."; exit 1; }
rm -f /tmp/hme-txc-upgrade.sh
echo "== Step 2 of 2: phone-home enrollment =="
read -rsp "Paste the reporting key for $NODE_KEY (hidden), then Enter: " TOKEN </dev/tty; echo
TOKEN="$(printf '%s' "$TOKEN" | tr -d '[:space:]')"
[ "${#TOKEN}" -ge 32 ] || { echo "STOP: key looks too short. Upgrade is done; reporting not installed."; exit 1; }
BODY="$(jq -nc --arg k "$NODE_KEY" --arg t "$TOKEN" '{node_key:$k,asset:"TXC",token:$t}')"
CODE="$(curl -sS -o /dev/null -w '%{http_code}' -H 'content-type: application/json' \
  -d "$BODY" "$BASE/api/public/hooks/node-enroll" || true)"
[ "$CODE" = "200" ] || { echo "STOP: enrollment rejected (HTTP $CODE). Upgrade is done; reporting not installed."; exit 1; }
umask 077
printf '%s\n' "$TOKEN" > /etc/hme-node-report.token
chown root:root /etc/hme-node-report.token; chmod 600 /etc/hme-node-report.token
unset TOKEN BODY
UNIT=$(systemctl list-units --type=service --state=running --no-legend | awk '{print $1}' | grep -m1 -i texitcoin || true)
curl -fsSL "$BASE/install/node-agent.sh" -o /tmp/hme-node-agent.sh
env NODE_KEY="$NODE_KEY" NODE_NAME="${NODE_NAME:-$NODE_KEY}" ASSET=TXC ${UNIT:+NODE_SERVICE=$UNIT} \
  bash /tmp/hme-node-agent.sh install
rm -f /tmp/hme-node-agent.sh
echo "UPGRADED AND REPORTING: $NODE_KEY"
