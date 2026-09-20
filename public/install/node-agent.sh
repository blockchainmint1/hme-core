#!/usr/bin/env bash
# ------------------------------------------------------------------
# TEXITcoin node reporter (agent) v1
#
# Reads a few harmless facts from the node and posts them to
# https://core.honest.money so the Monitor page can show this box.
#
# Read-only: never touches wallets, settings, blocks or funds.
#
#   bash node-agent.sh               # report once
#   bash node-agent.sh install       # report now + every 15 minutes (cron)
#   bash node-agent.sh uninstall     # stop reporting
#
# Optional overrides:
#   NODE_NAME=...    friendly name shown on the site (default: hostname)
#   TXC_CONF=...     path to texitcoin.conf
#   TXC_DATADIR=...  path to the data directory
# ------------------------------------------------------------------
set -uo pipefail

ENDPOINT="${ENDPOINT:-https://core.honest.money/api/public/hooks/node-report}"
SCRIPT_URL="${SCRIPT_URL:-https://core.honest.money/install/node-agent.sh}"
AGENT_PATH="/usr/local/bin/txc-node-agent.sh"
ASSET="${ASSET:-TXC}"
MODE="${1:-report}"

# ---------- find the CLI -------------------------------------------------
CLI=""
for c in /usr/bin/texitcoin-cli /usr/local/bin/texitcoin-cli "$HOME/texitcoin/src/texitcoin-cli" ./src/texitcoin-cli; do
  [ -x "$c" ] && CLI="$c" && break
done

# ---------- find conf + datadir -----------------------------------------
DATADIR="${TXC_DATADIR:-}"
CONF="${TXC_CONF:-}"
if [ -z "$DATADIR" ]; then
  for d in /var/lib/texitcoind "$HOME/.texitcoin"; do
    [ -d "$d" ] && DATADIR="$d" && break
  done
fi
if [ -z "$CONF" ]; then
  for f in /etc/texitcoin/texitcoin.conf "$DATADIR/texitcoin.conf" "$HOME/.texitcoin/texitcoin.conf"; do
    [ -f "$f" ] && CONF="$f" && break
  done
fi

ARGS=()
[ -n "$CONF" ] && ARGS+=("-conf=$CONF")
[ -n "$DATADIR" ] && ARGS+=("-datadir=$DATADIR")

rpc() {
  [ -z "$CLI" ] && return 1
  "$CLI" "${ARGS[@]}" "$@" 2>/dev/null
}

jget() { # jget <json> <key>  -- tiny scalar extractor, no jq needed
  printf '%s' "$1" | tr -d '\n' | sed -n "s/.*\"$2\"[[:space:]]*:[[:space:]]*\"\{0,1\}\([^\",}]*\).*/\1/p" | head -n1
}

collect() {
  HOSTNAME_V="$(hostname 2>/dev/null)"
  NODE_NAME_V="${NODE_NAME:-$HOSTNAME_V}"
  PUBIP="$(curl -s --max-time 5 ifconfig.me 2>/dev/null)"

  NETINFO="$(rpc getnetworkinfo)"
  SUBVER="$(jget "$NETINFO" subversion)"
  CONNS="$(jget "$NETINFO" connections)"

  CHAININFO="$(rpc getblockchaininfo)"
  BLOCKS="$(jget "$CHAININFO" blocks)"
  HEADERS="$(jget "$CHAININFO" headers)"

  OMNIINFO="$(rpc omni_getinfo)"
  OMNIVER="$(jget "$OMNIINFO" omnicoreversion_int)"
  [ -z "$OMNIVER" ] && OMNIVER="$(jget "$OMNIINFO" omnicoreversion)"
  OMNIBLOCK="$(jget "$OMNIINFO" block)"

  STM=false
  if rpc help omni_createpayload_sendtomany | grep -q sendtomany; then STM=true; fi

  F19=false
  if rpc omni_getactivations | grep -q '"featureid": 19'; then F19=true; fi

  DISKLINE="$(df -h / | awk 'NR==2{print $5" "$4}')"
  DISKPCT="$(printf '%s' "$DISKLINE" | awk '{print $1}' | tr -d '%')"
  DISKFREE="$(printf '%s' "$DISKLINE" | awk '{print $2}')"
  MEMAVAIL="$(free -m | awk '/^Mem:/{print $7}')"
  UPTIME_V="$(uptime -p 2>/dev/null || uptime)"
  LOAD1="$(awk '{print $1}' /proc/loadavg)"

  FAILS=0; WARNS=0
  [ -z "$SUBVER" ] && FAILS=$((FAILS+1))
  [ -z "$OMNIBLOCK" ] && WARNS=$((WARNS+1))
  [ "$STM" = false ] && WARNS=$((WARNS+1))
  [ -n "$DISKPCT" ] && [ "$DISKPCT" -ge 85 ] && WARNS=$((WARNS+1))
  VERDICT="ok"; [ "$WARNS" -gt 0 ] && VERDICT="warn"; [ "$FAILS" -gt 0 ] && VERDICT="fail"
}

post() {
  payload=$(cat <<EOF
{
  "node_key": "${HOSTNAME_V}",
  "node_name": "${NODE_NAME_V}",
  "asset": "${ASSET}",
  "hostname": "${HOSTNAME_V}",
  "public_ip": "${PUBIP}",
  "subversion": "${SUBVER}",
  "omni_version": "${OMNIVER}",
  "blocks": "${BLOCKS}",
  "headers": "${HEADERS}",
  "connections": "${CONNS}",
  "omni_block": "${OMNIBLOCK}",
  "has_send_to_many": ${STM},
  "feature19_active": ${F19},
  "disk_pct": "${DISKPCT}",
  "disk_free": "${DISKFREE}",
  "mem_available_mb": "${MEMAVAIL}",
  "uptime": "${UPTIME_V}",
  "load1": "${LOAD1}",
  "verdict": "${VERDICT}",
  "failures": ${FAILS},
  "warnings": ${WARNS}
}
EOF
)
  curl -s --max-time 20 -X POST "$ENDPOINT" -H 'content-type: application/json' -d "$payload"
  echo
}

case "$MODE" in
  report)
    collect
    echo "--------------------------------------------------"
    echo " node     : ${NODE_NAME_V} (${PUBIP})"
    echo " version  : ${SUBVER:-unknown}"
    echo " height   : ${BLOCKS:-?} / omni ${OMNIBLOCK:-not loaded}"
    echo " peers    : ${CONNS:-?}"
    echo " bulk send: ${STM}   feature 19 active: ${F19}"
    echo " disk     : ${DISKPCT:-?}% used, ${DISKFREE:-?} free"
    echo " verdict  : ${VERDICT} (${FAILS} fail, ${WARNS} warn)"
    echo "--------------------------------------------------"
    echo "posting to core.honest.money ..."
    post
    echo "Done. See it at https://core.honest.money/monitor/reports"
    ;;
  install)
    curl -fsSL "$SCRIPT_URL" -o "$AGENT_PATH" && chmod +x "$AGENT_PATH"
    LINE="*/15 * * * * NODE_NAME=${NODE_NAME:-$(hostname)} bash $AGENT_PATH report >/dev/null 2>&1"
    ( crontab -l 2>/dev/null | grep -v txc-node-agent ; echo "$LINE" ) | crontab -
    echo "Installed. This node now reports every 15 minutes."
    NODE_NAME="${NODE_NAME:-$(hostname)}" bash "$AGENT_PATH" report
    ;;
  uninstall)
    crontab -l 2>/dev/null | grep -v txc-node-agent | crontab -
    rm -f "$AGENT_PATH"
    echo "Removed. This node no longer reports."
    ;;
  *)
    echo "usage: bash node-agent.sh [report|install|uninstall]"
    ;;
esac
