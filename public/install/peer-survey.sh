#!/usr/bin/env bash
# peer-survey.sh -- READ ONLY census of which TEXITcoin nodes are on the
# network and which of them parse the Omni token layer.
#
#   curl -fsSL https://core.honest.money/install/peer-survey.sh | bash -s 100
#
# The number is how many known addresses to try (default 100).
# Nothing here sends coins or changes balances: every call is getnetworkinfo,
# getpeerinfo, getnodeaddresses, addnode <onetry>, and disconnectnode.
# Each probe is a normal outbound connect, held for a few seconds, then closed.
#
# Limits to keep in mind when reading the numbers:
#  - it only sees addresses our node has been told about (gossip) -- firewalled
#    or private nodes (many exchanges) never appear, so this is a FLOOR not a
#    ceiling;
#  - a probe only succeeds if the remote accepts inbound connections.
#
# ---------------------------------------------------------------------------
# VERSION LOG
#   v1  2026-09-19  Initial release: connected-peer table, sampled crawl of
#                   known addresses, Omni-aware classification, saved report.
#   v2  2026-10-03  Finds the node on its own: reads the running texitcoind's
#                   user, -datadir and -conf, falls back to the standard
#                   install paths (/var/lib/texitcoin etc.), and talks to the
#                   node as its owner. Works the same from root, ubuntu, or
#                   the texitcoin user. Report file is actually written now.
# ---------------------------------------------------------------------------
PEER_SURVEY_VERSION="v2"
set -uo pipefail

SAMPLE="${1:-100}"
RAW="$(mktemp)"
trap 'rm -f "$RAW"' EXIT

FAILS=0
c_dim=$'\033[2m'; c_grn=$'\033[32m'; c_yel=$'\033[33m'; c_red=$'\033[31m'; c_off=$'\033[0m'
head_() { echo ""; echo "== $* =========================================================="; }

# --- locate the CLI ----------------------------------------------------------
CLI=""
for d in /usr/local/bin /usr/bin "$HOME/texitcoin/src" "$HOME/texitcoin" /home/ubuntu/texitcoin/src /root/texitcoin/src; do
  [ -z "$CLI" ] && [ -x "$d/texitcoin-cli" ] && CLI="$d/texitcoin-cli"
done
[ -z "$CLI" ] && CLI="$(command -v texitcoin-cli 2>/dev/null || true)"
if [ -z "$CLI" ]; then
  echo "texitcoin-cli not found -- run this on the node box"
  exit 1
fi

# --- find the running node: who owns it, where its data + settings live ------
OWNER=""; DATADIR="${TXC_DATADIR:-}"; CONF="${TXC_CONF:-}"
NODEPID="$(pgrep -x texitcoind 2>/dev/null | head -n1 || true)"
PSLINE=""
[ -n "$NODEPID" ] && PSLINE="$(ps -o user:32=,args= -p "$NODEPID" 2>/dev/null | sed 's/  */ /g' || true)"
if [ -n "$PSLINE" ]; then
  OWNER="$(echo "$PSLINE" | awk '{print $1}')"
  [ -z "$DATADIR" ] && DATADIR="$(echo "$PSLINE" | grep -oE -- '-datadir=[^ ]+' | head -n1 | cut -d= -f2-)"
  [ -z "$CONF" ]    && CONF="$(echo "$PSLINE" | grep -oE -- '-conf=[^ ]+' | head -n1 | cut -d= -f2-)"
fi
if [ -z "$DATADIR" ]; then
  OWNER_HOME=""
  [ -n "$OWNER" ] && OWNER_HOME="$(getent passwd "$OWNER" | cut -d: -f6)"
  for d in /var/lib/texitcoin /var/lib/texitcoind ${OWNER_HOME:+$OWNER_HOME/.texitcoin} "$HOME/.texitcoin" /home/ubuntu/.texitcoin /root/.texitcoin; do
    [ -d "$d" ] && DATADIR="$d" && break
  done
fi
if [ -z "$CONF" ]; then
  for f in "$DATADIR/texitcoin.conf" /etc/texitcoin/texitcoin.conf /var/lib/texitcoin/texitcoin.conf; do
    [ -f "$f" ] && CONF="$f" && break
  done
fi

ARGS=()
[ -n "$DATADIR" ] && ARGS+=("-datadir=$DATADIR")
[ -n "$CONF" ]    && ARGS+=("-conf=$CONF")

# Talk to the node as whoever owns it (so the cookie / conf are readable).
AS=()
ME="$(id -un)"
if [ -n "$OWNER" ] && [ "$OWNER" != "$ME" ]; then
  if [ "$(id -u)" -eq 0 ]; then AS=(runuser -u "$OWNER" --)
  elif sudo -n true 2>/dev/null; then AS=(sudo -n -u "$OWNER")
  fi
fi

rpc() { "${AS[@]}" "$CLI" "${ARGS[@]}" "$@" 2>/dev/null; }

# --- report file: somewhere we can always write -------------------------------
REPORT_DIR="$HOME"
[ -w "$REPORT_DIR" ] || REPORT_DIR="/tmp"
REPORT="$REPORT_DIR/peer-survey-$(date -u +%Y%m%d-%H%M%S).txt"
exec > >(tee -a "$REPORT") 2>&1

# subver_of <ip>  -> the subversion string of a currently connected peer, or ""
subver_of() {
  rpc getpeerinfo | awk -v ip="$1" '
    /"addr":/ { pend = (index($0, ip ":") > 0) }
    /"subver":/ && pend {
      s = $0
      sub(/.*"subver"[[:space:]]*:[[:space:]]*"/, "", s)
      sub(/".*/, "", s)
      print s
      exit
    }'
}

print_summary() {
  local TOTAL KNOWN OMNI
  TOTAL=$(wc -l < "$RAW" 2>/dev/null)
  TOTAL=${TOTAL:-0}
  KNOWN=$(grep -qi 'omni' "$RAW" 2>/dev/null && grep -ci 'omni' "$RAW" || echo 0)
  head_ "SURVEY SUMMARY"
  echo "  probed OK : $TOTAL node(s)"
  echo "  Omni-aware: $KNOWN node(s) parse the token layer -- these MUST be on the"
  echo "              Send To Many build before any activation is broadcast"
  echo ""
  echo "  version breakdown:"
  sort "$RAW" 2>/dev/null | uniq -c | sort -rn | sed 's/^/    /'
  echo ""
  if [ -s "$REPORT" ]; then
    echo "  full report saved to: $REPORT"
  fi
}
trap 'echo ""; echo "interrupted -- partial results below"; print_summary; exit 130' INT

echo ""
echo "################################################################"
echo "#  TEXITcoin peer survey $PEER_SURVEY_VERSION -- who is out there?"
echo "#  host: $(hostname)   $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo "################################################################"

# ================================================== 1. currently connected ===
head_ "1. peers connected right now"
NET=$(rpc getnetworkinfo)
if [ -z "$NET" ]; then
  echo "  ${c_red}the node is not answering RPC.${c_off}"
  echo "  ${c_dim}node process : ${PSLINE:-<texitcoind not running>}${c_off}"
  echo "  ${c_dim}cli          : $CLI${c_off}"
  echo "  ${c_dim}running as   : ${OWNER:-$ME}${c_off}"
  echo "  ${c_dim}datadir      : ${DATADIR:-<none found>}${c_off}"
  echo "  ${c_dim}conf         : ${CONF:-<none found>}${c_off}"
  echo "  ${c_dim}error        : $("${AS[@]}" "$CLI" "${ARGS[@]}" getnetworkinfo 2>&1 | head -n2)${c_off}"
  echo "  Paste these lines into the chat."
  exit 1
fi
CONNS=$(echo "$NET" | grep -o '"connections"[[:space:]]*:[[:space:]]*[0-9]\+' | grep -o '[0-9]\+$')
echo "  ${c_dim}this node has ${CONNS:-0} connection(s)${c_off}"
if [ "${CONNS:-0}" -lt 3 ]; then
  echo "  ${c_yel}few connections -- the address list below will be thin. Try again once${c_off}"
  echo "  ${c_yel}the node has chatted with more peers.${c_off}"
fi
rpc getpeerinfo | awk '
  /"addr":/ {
    a = $0
    sub(/.*"addr"[[:space:]]*:[[:space:]]*"/, "", a)
    sub(/".*/, "", a)
    pend = 1
  }
  /"subver":/ && pend {
    s = $0
    sub(/.*"subver"[[:space:]]*:[[:space:]]*"/, "", s)
    sub(/".*/, "", s)
    print a "\t" s
    pend = 0
  }' | while IFS=$'\t' read -r addr sv; do
  if echo "$sv" | grep -qi omni; then
    echo "  ${c_grn}OMNI${c_off}  $addr  $sv"
  else
    echo "  ${c_dim}base${c_off}  $addr  $sv"
  fi
done

# ============================================ 2. addresses the node knows ====
head_ "2. known addresses (from gossip)"
ADDRS=$(rpc getnodeaddresses 0 | awk '
  /"address":/ {
    a = $0
    sub(/.*"address"[[:space:]]*:[[:space:]]*"/, "", a)
    sub(/".*/, "", a)
    pend = 1
  }
  /"port":/ && pend {
    p = $0
    gsub(/[^0-9]/, "", p)
    if (a != "" && p != "") print a ":" p
    pend = 0
  }' | sort -u | grep -v '^0\.\|^127\.\|^10\.\|^192\.168\.\|^169\.254\.\|^172\.\(1[6-9]\|2[0-9]\|3[01]\)\.\|^::1\|^\[' || true)
KNOWN_COUNT=$(echo "$ADDRS" | grep -c . || true)
echo "  ${c_dim}$KNOWN_COUNT routable address(es) known${c_off}"
if [ "${KNOWN_COUNT:-0}" -eq 0 ]; then
  echo "  ${c_red}no addresses known -- the node has not gossiped yet. Re-run later.${c_off}"
  exit 1
fi
if [ "$SAMPLE" -gt "$KNOWN_COUNT" ]; then SAMPLE="$KNOWN_COUNT"; fi
PROBE=$(echo "$ADDRS" | shuf -n "$SAMPLE")
echo "  ${c_dim}probing a random sample of $SAMPLE (pass a number to change: bash -s 250)${c_off}"

# ====================================================== 3. the crawl itself ===
head_ "3. knocking on doors"
echo "  ${c_dim}each probe: connect, read version banner, disconnect. Ctrl-C anytime --${c_off}"
echo "  ${c_dim}partial results are still summarised.${c_off}"
echo ""

CHECKED=0
OKCOUNT=0
for target in $PROBE; do
  CHECKED=$((CHECKED + 1))
  ip="${target%:*}"
  [ -z "$ip" ] && continue
  SV=$(subver_of "$ip")
  if [ -z "$SV" ]; then
    rpc addnode "$target" onetry >/dev/null 2>&1
    for _ in $(seq 1 8); do
      sleep 1
      SV=$(subver_of "$ip")
      [ -n "$SV" ] && break
    done
    [ -n "$SV" ] && rpc disconnectnode "$target" >/dev/null 2>&1
  fi
  if [ -n "$SV" ]; then
    OKCOUNT=$((OKCOUNT + 1))
    echo "$SV" >> "$RAW"
    if echo "$SV" | grep -qi omni; then
      echo "  ${c_grn}OMNI${c_off}  $target  $SV"
    else
      echo "  ${c_dim}base${c_off}  $target  $SV"
    fi
  else
    echo "  ${c_dim}----${c_off}  $target  ${c_dim}no answer${c_off}"
  fi
  [ $((CHECKED % 10)) -eq 0 ] && \
    echo "  ${c_dim}... $CHECKED/$SAMPLE tried, $OKCOUNT answered${c_off}"
done

# ========================================================== 4. the verdict ===
print_summary

echo ""
if [ "$OKCOUNT" -eq 0 ]; then
  echo "  ${c_red}No node answered. Firewalls, wrong port, or the node just started.${c_off}"
  FAILS=1
fi
echo "  peer-survey $PEER_SURVEY_VERSION   $(date -u '+%H:%M:%S UTC')"
echo "  Copy the summary above into the chat and we will map it against who"
echo "  needs the Send To Many build before activation."
echo ""
exit $FAILS
