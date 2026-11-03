#!/usr/bin/env bash
# ------------------------------------------------------------------
# HME node reporter (TXC / ISK / ZCU)
#
# Reads a set of harmless facts from the node and posts them to
# https://core.honest.money so the Monitor pages can show this box
# in full detail.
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

AGENT_VERSION="2.7"
ENDPOINT="${ENDPOINT:-https://core.honest.money/api/public/hooks/node-report}"
SCRIPT_URL="${SCRIPT_URL:-https://core.honest.money/install/node-agent.sh}"
AGENT_PATH="/usr/local/bin/txc-node-agent.sh"
ASSET="${ASSET:-TXC}"
case "$ASSET" in
  TXC) COIN=texitcoin; DEFAULT_PORT=15740; NODE_KIND=txc ;;
  ISK) COIN=iskandercoin; DEFAULT_PORT=25366; NODE_KIND=isk ;;
  ZCU) COIN=texitcoin; DEFAULT_PORT=8747; NODE_KIND=geth ;;
  *) echo "Unsupported reporting asset" >&2; exit 1 ;;
esac
MODE="${1:-report}"
TOKEN_FILE="${NODE_REPORT_TOKEN_FILE:-/etc/hme-node-report.token}"

# ---------- find the CLI -------------------------------------------------
CLI="${NODE_CLI:-}"
for c in "$CLI" "/usr/bin/$COIN-cli" "/usr/local/bin/$COIN-cli" "$HOME/$COIN/src/$COIN-cli" "./src/$COIN-cli"; do
  [ -x "$c" ] && CLI="$c" && break
done
DAEMON="${NODE_DAEMON:-}"
for d in "$DAEMON" "/usr/bin/${COIN}d" "/usr/local/bin/${COIN}d" "$HOME/$COIN/src/${COIN}d"; do
  [ -x "$d" ] && DAEMON="$d" && break
done

# ---------- find conf + datadir -----------------------------------------
DATADIR="${NODE_DATADIR:-${TXC_DATADIR:-}}"
CONF="${NODE_CONF:-${TXC_CONF:-}}"
if [ -z "$DATADIR" ]; then
  for d in "/var/lib/${COIN}d" "/var/lib/$COIN" "$HOME/.$COIN"; do
    [ -d "$d" ] && DATADIR="$d" && break
  done
fi
if [ -z "$CONF" ]; then
  for f in "/etc/$COIN/$COIN.conf" "$DATADIR/$COIN.conf" "/var/lib/$COIN/$COIN.conf" "$HOME/.$COIN/$COIN.conf"; do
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

# ---------- geth (ZCU / EVM) collector ------------------------------------
# Used when there is no texitcoin-cli but a geth-compatible node is up.
GETH_PORT=""
CHAINID=""

collect_geth() {
  NODE_KIND="geth"
  HOSTNAME_V="$(hostname 2>/dev/null)"
  NODE_NAME_V="${NODE_NAME:-$HOSTNAME_V}"
  PUBIP="$(curl -s --max-time 5 ifconfig.me 2>/dev/null)"

  for p in "${GETH_PORT_OVERRIDE:-}" 8747 8545 8647; do
    [ -z "$p" ] && continue
    if curl -s --max-time 3 -X POST "http://127.0.0.1:$p" -H 'content-type: application/json' \
        -d '{"jsonrpc":"2.0","id":1,"method":"web3_clientVersion","params":[]}' | grep -q '"result"'; then
      GETH_PORT="$p"; break
    fi
  done

  gr() {
    [ -z "$GETH_PORT" ] && return 1
    curl -s --max-time 5 -X POST "http://127.0.0.1:$GETH_PORT" \
      -H 'content-type: application/json' \
      -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$1\",\"params\":$2}"
  }

  SUBVER="$(jget "$(gr web3_clientVersion '[]')" result)"
  CHAINID_HEX="$(jget "$(gr eth_chainId '[]')" result)"
  CHAINID=""; [ -n "$CHAINID_HEX" ] && CHAINID=$((16#${CHAINID_HEX#0x}))
  BLOCKS_HEX="$(jget "$(gr eth_blockNumber '[]')" result)"
  BLOCKS=""; [ -n "$BLOCKS_HEX" ] && BLOCKS=$((16#${BLOCKS_HEX#0x}))
  HEADERS="$BLOCKS"
  CONNS_HEX="$(jget "$(gr net_peerCount '[]')" result)"
  CONNS=""; [ -n "$CONNS_HEX" ] && CONNS=$((16#${CONNS_HEX#0x}))
  PEERS_IN=""; PEERS_OUT=""; PROTO=""; BANNED=""; LISTEN_PORT=""
  DIFF=""; HASHRATE=""; MPCOUNT=""; MPBYTES=""
  PRUNED="false"; TXINDEX=false; MEDIANTIME=""; TIPHASH=""

  SYNCING_HEX="$(jget "$(gr eth_syncing '[]')" result)"
  IS_SYNCING=true
  [ "$SYNCING_HEX" = "false" ] && IS_SYNCING=false
  VPROG=""; [ "$IS_SYNCING" = false ] && VPROG="1"
  SYNCLAG=0; [ "$IS_SYNCING" = true ] && SYNCLAG=1

  TIPTIME="$(jget "$(gr eth_getBlockByNumber '["latest",false]')" timestamp)"
  [ -n "$TIPTIME" ] && TIPTIME=$((16#${TIPTIME#0x}))

  # geth data directory (for chain size), if we can spot it
  GETHDIR="$(pgrep -a geth 2>/dev/null | grep -oE '\--datadir[= ][^ ]+' | head -n1 | sed 's/^--datadir[= ]//')"
  [ -z "$GETHDIR" ] && [ -d "$HOME/.ethereum" ] && GETHDIR="$HOME/.ethereum"
  SIZEDISK=""
  if [ -n "$GETHDIR" ]; then SIZEDISK="$(du -sb "$GETHDIR" 2>/dev/null | awk '{print $1}')"; fi
  DATADIR="$GETHDIR"; CONF=""; DAEMON="$(command -v geth 2>/dev/null)"
  BUILDDATE=""; [ -n "$DAEMON" ] && BUILDDATE="$(date -u -r "$DAEMON" '+%Y-%m-%d' 2>/dev/null)"

  OMNIVER=""; OMNIBLOCK=""; CONSENSUS=""; STM=false; F19=false

  # ---- machine ---------------------------------------------------------
  DISKLINE="$(df -h / | awk 'NR==2{print $5" "$4}')"
  DISKPCT="$(printf '%s' "$DISKLINE" | awk '{print $1}' | tr -d '%')"
  DISKFREE="$(printf '%s' "$DISKLINE" | awk '{print $2}')"
  MEMAVAIL="$(free -m | awk '/^Mem:/{print $7}')"
  MEMTOTAL="$(free -m | awk '/^Mem:/{print $2}')"
  SWAPUSED="$(free -m | awk '/^Swap:/{print $3}')"
  CPUS="$(nproc 2>/dev/null)"
  UPTIME_V="$(uptime -p 2>/dev/null || uptime)"
  LOAD1="$(awk '{print $1}' /proc/loadavg)"
  LOAD5="$(awk '{print $2}' /proc/loadavg)"
  LOAD15="$(awk '{print $3}' /proc/loadavg)"
  SERVICE_UNIT=""
  SERVICE_STATE="unknown"
  for u in geth zcu-node zcu eth-node; do
    st="$(systemctl is-active "$u" 2>/dev/null)"
    [ -z "$st" ] && continue
    [ "$SERVICE_STATE" = "unknown" ] && { SERVICE_STATE="$st"; SERVICE_UNIT="$u"; }
    if [ "$st" = "active" ]; then SERVICE_STATE="active"; SERVICE_UNIT="$u"; break; fi
  done
  if [ "$SERVICE_STATE" != "active" ] && pgrep -x geth >/dev/null 2>&1; then
    SERVICE_STATE="running"; SERVICE_UNIT="process (no systemd unit found)"
  fi
  LOGERR=0

  # ---- verdict ---------------------------------------------------------
  FAILS=0; WARNS=0
  [ -z "$SUBVER" ] && FAILS=$((FAILS+1))
  [ "$IS_SYNCING" = true ] && WARNS=$((WARNS+1))
  [ -n "$DISKPCT" ] && [ "$DISKPCT" -ge 85 ] && WARNS=$((WARNS+1))
  [ -n "$CONNS" ] && [ "$CONNS" -lt 2 ] && WARNS=$((WARNS+1))
  VERDICT="ok"; [ "$WARNS" -gt 0 ] && VERDICT="warn"; [ "$FAILS" -gt 0 ] && VERDICT="fail"
}

collect() {
  HOSTNAME_V="$(hostname 2>/dev/null)"
  NODE_NAME_V="${NODE_NAME:-$HOSTNAME_V}"
  PUBIP="$(curl -s --max-time 5 ifconfig.me 2>/dev/null)"

  # No TEXITcoin node? If a geth is answering, report that instead.
  if [ "$ASSET" = "ZCU" ] || { [ "$ASSET" = "TXC" ] && [ -z "$CLI" ] && { [ "${FORCE_GETH:-}" = "1" ] || pgrep -x geth >/dev/null 2>&1; }; }; then
    collect_geth
    return
  fi

  # ---- network ----------------------------------------------------------
  NETINFO="$(rpc getnetworkinfo)"
  SUBVER="$(jget "$NETINFO" subversion)"
  CONNS="$(jget "$NETINFO" connections)"
  PEERS_IN="$(jget "$NETINFO" connections_in)"
  PEERS_OUT="$(jget "$NETINFO" connections_out)"
  PROTO="$(jget "$NETINFO" protocolversion)"

  PEERINFO="$(rpc getpeerinfo)"
  if [ -z "$PEERS_IN" ]; then
    PEERS_IN="$(printf '%s' "$PEERINFO" | grep -c '"inbound": true')"
    PEERS_OUT="$(printf '%s' "$PEERINFO" | grep -c '"inbound": false')"
  fi
  BANNED="$(rpc listbanned | grep -c 'address')"

  LISTEN_PORT=""
  if [ -n "$CONF" ]; then
    LISTEN_PORT="$(grep -E '^[[:space:]]*port[[:space:]]*=' "$CONF" 2>/dev/null | tail -n1 | cut -d= -f2 | tr -d ' ')"
  fi
  [ -z "$LISTEN_PORT" ] && LISTEN_PORT="$DEFAULT_PORT"

  # ---- chain -----------------------------------------------------------
  CHAININFO="$(rpc getblockchaininfo)"
  BLOCKS="$(jget "$CHAININFO" blocks)"
  HEADERS="$(jget "$CHAININFO" headers)"
  DIFF="$(jget "$CHAININFO" difficulty)"
  VPROG="$(jget "$CHAININFO" verificationprogress)"
  SIZEDISK="$(jget "$CHAININFO" size_on_disk)"
  PRUNED="$(jget "$CHAININFO" pruned)"
  MEDIANTIME="$(jget "$CHAININFO" mediantime)"
  TIPHASH="$(jget "$CHAININFO" bestblockhash)"
  TIPTIME=""
  if [ -n "$TIPHASH" ]; then
    TIPTIME="$(jget "$(rpc getblockheader "$TIPHASH")" time)"
  fi
  [ -z "$TIPTIME" ] && TIPTIME="$MEDIANTIME"
  HASHRATE="$(rpc getnetworkhashps 2>/dev/null | tr -d '\n')"
  SYNCLAG=0
  if [ -n "$BLOCKS" ] && [ -n "$HEADERS" ]; then SYNCLAG=$((HEADERS - BLOCKS)); fi

  MEMPOOL="$(rpc getmempoolinfo)"
  MPCOUNT="$(jget "$MEMPOOL" size)"
  MPBYTES="$(jget "$MEMPOOL" bytes)"

  TXINDEX=false
  if [ -n "$CONF" ] && grep -qE '^[[:space:]]*txindex[[:space:]]*=[[:space:]]*1' "$CONF" 2>/dev/null; then TXINDEX=true; fi

  # ---- omni (token layer) ----------------------------------------------
  OMNIINFO="$(rpc omni_getinfo)"
  OMNIVER="$(jget "$OMNIINFO" omnicoreversion)"
  [ -z "$OMNIVER" ] && OMNIVER="$(jget "$OMNIINFO" omnicoreversion_int)"
  OMNIBLOCK="$(jget "$OMNIINFO" block)"
  CONSENSUS="$(jget "$(rpc omni_getcurrentconsensushash)" consensushash)"

  # Send To Many: judged by DISPATCH, never by help text.
  # (help lies: "unknown command: omni_createpayload_sendtomany" contains the
  # command name, so a text match would wrongly report it as installed.)
  # A no-argument call is pure encoding -- nothing is broadcast, nothing spent.
  # An installed build rejects the empty call with -32602 (wrong number of
  # arguments) or returns its usage text; an uninstalled build returns
  # -32601 / "unknown command"; a connection or auth failure returns neither.
  STM=false
  if [ -n "$CLI" ]; then
    STMPROBE="$( "$CLI" "${ARGS[@]}" omni_createpayload_sendtomany 2>&1 | head -5 )"
    if echo "$STMPROBE" | grep -q -- '-32602' \
       || { echo "$STMPROBE" | grep -qi 'omni_createpayload_sendtomany' \
            && echo "$STMPROBE" | grep -qi 'argument'; } \
       || { echo "$STMPROBE" | grep -q -- 'error code: -1' \
            && echo "$STMPROBE" | grep -qi 'send-to-many'; }; then
      if ! echo "$STMPROBE" | grep -qi 'unknown command\|method not found\|code":-32601'; then
        STM=true
      fi
    fi
  fi

  F19=false
  if rpc omni_getactivations | grep -q '"featureid": 19'; then F19=true; fi

  # ---- machine ---------------------------------------------------------
  DISKLINE="$(df -h / | awk 'NR==2{print $5" "$4}')"
  DISKPCT="$(printf '%s' "$DISKLINE" | awk '{print $1}' | tr -d '%')"
  DISKFREE="$(printf '%s' "$DISKLINE" | awk '{print $2}')"
  MEMAVAIL="$(free -m | awk '/^Mem:/{print $7}')"
  MEMTOTAL="$(free -m | awk '/^Mem:/{print $2}')"
  SWAPUSED="$(free -m | awk '/^Swap:/{print $3}')"
  CPUS="$(nproc 2>/dev/null)"
  UPTIME_V="$(uptime -p 2>/dev/null || uptime)"
  LOAD1="$(awk '{print $1}' /proc/loadavg)"
  LOAD5="$(awk '{print $2}' /proc/loadavg)"
  LOAD15="$(awk '{print $3}' /proc/loadavg)"
  BUILDDATE=""
  [ -n "$DAEMON" ] && BUILDDATE="$(date -u -r "$DAEMON" '+%Y-%m-%d' 2>/dev/null)"
  SERVICE_UNIT=""
  SERVICE_STATE="unknown"
  for u in "${NODE_SERVICE:-${COIN}d}" "$COIN" "${ASSET,,}" coind; do
    st="$(systemctl is-active "$u" 2>/dev/null)"
    [ -z "$st" ] && continue
    [ "$SERVICE_STATE" = "unknown" ] && { SERVICE_STATE="$st"; SERVICE_UNIT="$u"; }
    if [ "$st" = "active" ]; then SERVICE_STATE="active"; SERVICE_UNIT="$u"; break; fi
  done
  if [ "$SERVICE_STATE" != "active" ] && pgrep -x "${COIN}d" >/dev/null 2>&1; then
    SERVICE_STATE="running"; SERVICE_UNIT="process (no systemd unit found)"
  fi
  LOGERR=0
  DEBUGLOG=""
  for l in "$DATADIR/debug.log" "$DATADIR/$COIN/debug.log" "/var/log/${COIN}d/debug.log"; do
    [ -f "$l" ] && DEBUGLOG="$l" && break
  done
  if [ -n "$DEBUGLOG" ]; then
    LOGERR="$(tail -n 2000 "$DEBUGLOG" 2>/dev/null | grep -ciE 'error|corrupt|fatal' || true)"
  fi

  # ---- verdict ---------------------------------------------------------
  FAILS=0; WARNS=0
  [ -z "$SUBVER" ] && FAILS=$((FAILS+1))
  [ -z "$OMNIBLOCK" ] && WARNS=$((WARNS+1))
  [ "$ASSET" = "TXC" ] && [ "$STM" = false ] && WARNS=$((WARNS+1))
  [ -n "$DISKPCT" ] && [ "$DISKPCT" -ge 85 ] && WARNS=$((WARNS+1))
  [ "$SYNCLAG" -gt 3 ] && WARNS=$((WARNS+1))
  [ -n "$CONNS" ] && [ "$CONNS" -lt 3 ] && WARNS=$((WARNS+1))
  VERDICT="ok"; [ "$WARNS" -gt 0 ] && VERDICT="warn"; [ "$FAILS" -gt 0 ] && VERDICT="fail"
}

nn() { # number or null
  if [ -z "${1:-}" ]; then printf 'null'; else printf '"%s"' "$1"; fi
}

json_string() {
  jq -Rn --arg value "${1:-}" '$value'
}

post() {
  command -v jq >/dev/null || { echo "jq is required for safe report encoding" >&2; return 1; }
  if [ ! -r "$TOKEN_FILE" ]; then
    echo "Reporting is not enrolled: missing protected node credential file." >&2
    return 1
  fi
  payload=$(cat <<EOF
{
  "node_key": $(json_string "${NODE_KEY:-$HOSTNAME_V}"),
  "node_name": $(json_string "${NODE_NAME_V}"),
  "asset": $(json_string "${ASSET}"),
  "hostname": $(json_string "${HOSTNAME_V}"),
  "public_ip": $(json_string "${PUBIP}"),
  "subversion": $(json_string "${SUBVER}"),
  "omni_version": $(json_string "${OMNIVER}"),
  "blocks": $(nn "$BLOCKS"),
  "headers": $(nn "$HEADERS"),
  "connections": $(nn "$CONNS"),
  "peers_in": $(nn "$PEERS_IN"),
  "peers_out": $(nn "$PEERS_OUT"),
  "banned_count": $(nn "$BANNED"),
  "listen_port": $(nn "$LISTEN_PORT"),
  "omni_block": $(nn "$OMNIBLOCK"),
  "omni_consensus_hash": $(json_string "${CONSENSUS}"),
  "has_send_to_many": ${STM},
  "feature19_active": ${F19},
  "difficulty": $(nn "$DIFF"),
  "network_hashrate": $(nn "$HASHRATE"),
  "mempool_tx_count": $(nn "$MPCOUNT"),
  "mempool_bytes": $(nn "$MPBYTES"),
  "verification_progress": $(nn "$VPROG"),
  "chain_tip_unix": $(nn "$TIPTIME"),
  "sync_lag": $(nn "$SYNCLAG"),
  "size_on_disk": $(nn "$SIZEDISK"),
  "pruned": $(json_string "${PRUNED}"),
  "txindex": ${TXINDEX},
  "disk_pct": $(nn "$DISKPCT"),
  "disk_free": $(json_string "${DISKFREE}"),
  "mem_available_mb": $(nn "$MEMAVAIL"),
  "mem_total_mb": $(nn "$MEMTOTAL"),
  "swap_used_mb": $(nn "$SWAPUSED"),
  "cpu_count": $(nn "$CPUS"),
  "uptime": $(json_string "${UPTIME_V}"),
  "load1": $(nn "$LOAD1"),
  "load5": $(nn "$LOAD5"),
  "load15": $(nn "$LOAD15"),
  "datadir": $(json_string "${DATADIR}"),
  "conf_path": $(json_string "${CONF}"),
  "binary_path": $(json_string "${DAEMON}"),
  "build_date": $(json_string "${BUILDDATE}"),
  "service_state": $(json_string "${SERVICE_STATE}"),
  "log_errors": $(nn "$LOGERR"),
  "agent_version": $(json_string "${AGENT_VERSION}"),
  "extra": { "protocol_version": $(json_string "${PROTO}"), "best_block_hash": $(json_string "${TIPHASH}"), "service_unit": $(json_string "${SERVICE_UNIT}"), "node_kind": $(json_string "${NODE_KIND}"), "chain_id": $(json_string "${CHAINID:-}"), "geth_port": $(json_string "${GETH_PORT}") },
  "verdict": $(json_string "${VERDICT}"),
  "failures": ${FAILS},
  "warnings": ${WARNS}
}
EOF
)
  # Read the credential through a protected curl config file, never a URL or
  # command-line argument visible in process listings.
  local auth_config
  auth_config=$(mktemp)
  chmod 600 "$auth_config"
  printf 'header = "Authorization: Bearer %s"\n' "$(cat "$TOKEN_FILE")" > "$auth_config"
  curl -fsS --max-time 20 --config "$auth_config" -X POST "$ENDPOINT" -H 'content-type: application/json' -d "$payload"
  local status=$?
  rm -f "$auth_config"
  echo
  return "$status"
}

case "$MODE" in
  report)
    collect
    echo "--------------------------------------------------"
    echo " node      : ${NODE_NAME_V} (${PUBIP})"
    echo " version   : ${SUBVER:-unknown}   built ${BUILDDATE:-?}"
    echo " service   : ${SERVICE_STATE}"
    echo " height    : ${BLOCKS:-?} / headers ${HEADERS:-?} (lag ${SYNCLAG})"
    if [ "$NODE_KIND" = "geth" ]; then
      echo " chain id  : ${CHAINID:-?}   rpc port ${GETH_PORT:-none}"
    else
      echo " omni      : ${OMNIVER:-not loaded} at block ${OMNIBLOCK:-?}"
      echo " consensus : ${CONSENSUS:-unavailable}"
    fi
    echo " peers     : ${CONNS:-?} (in ${PEERS_IN:-?} / out ${PEERS_OUT:-?})"
    if [ "$NODE_KIND" = "geth" ]; then
      echo " syncing   : ${IS_SYNCING:-?}"
    else
      echo " mempool   : ${MPCOUNT:-?} tx, ${MPBYTES:-?} bytes"
      echo " bulk send : ${STM}   feature 19 active: ${F19}"
    fi
    echo " chain size: ${SIZEDISK:-?} bytes"
    echo " disk      : ${DISKPCT:-?}% used, ${DISKFREE:-?} free"
    echo " memory    : ${MEMAVAIL:-?} MB free of ${MEMTOTAL:-?} MB, swap ${SWAPUSED:-?} MB"
    echo " load      : ${LOAD1} ${LOAD5} ${LOAD15} on ${CPUS:-?} cpus"
    echo " log errors: ${LOGERR} in last 2000 lines"
    echo " verdict   : ${VERDICT} (${FAILS} fail, ${WARNS} warn)"
    echo "--------------------------------------------------"
    echo "posting to core.honest.money ..."
    post || exit 1
    echo "Done. See it at https://core.honest.money/monitor/reports"
    ;;
  install)
    curl -fsSL "$SCRIPT_URL" -o "$AGENT_PATH" || exit 1
    chmod 0755 "$AGENT_PATH"
    # Carry whatever we detected (or were handed) into the cron line so the
    # 15-minute reports use the same conf/datadir as this install run.
    ENV_ARGS=("NODE_NAME=${NODE_NAME:-$(hostname)}" "ASSET=$ASSET" "NODE_REPORT_TOKEN_FILE=$TOKEN_FILE")
    [ -n "$CONF" ] && ENV_ARGS+=("TXC_CONF=$CONF")
    [ -n "$DATADIR" ] && ENV_ARGS+=("TXC_DATADIR=$DATADIR")
    [ -n "$CLI" ] && ENV_ARGS+=("NODE_CLI=$CLI")
    [ -n "$DAEMON" ] && ENV_ARGS+=("NODE_DAEMON=$DAEMON")
    [ -n "${NODE_SERVICE:-}" ] && ENV_ARGS+=("NODE_SERVICE=$NODE_SERVICE")
    [ -n "${NODE_KEY:-}" ] && ENV_ARGS+=("NODE_KEY=$NODE_KEY")
    [ -n "${GETH_PORT_OVERRIDE:-}" ] && ENV_ARGS+=("GETH_PORT_OVERRIDE=$GETH_PORT_OVERRIDE")
    printf -v COMMAND '%q ' env "${ENV_ARGS[@]}" bash "$AGENT_PATH" report
    # Cron treats percent signs specially even inside shell quotes.
    COMMAND=${COMMAND//%/\\%}
    LINE="*/15 * * * * $COMMAND >/dev/null 2>&1"
    ( crontab -l 2>/dev/null | grep -v txc-node-agent ; echo "$LINE" ) | crontab -

    echo "Agent and 15-minute schedule installed. An enrolled credential is required for accepted reports."
    env "${ENV_ARGS[@]}" bash "$AGENT_PATH" report || exit 1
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
