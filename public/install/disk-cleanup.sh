#!/usr/bin/env bash
# ------------------------------------------------------------------
# TEXITcoin node disk cleanup v1
#
#   bash disk-cleanup.sh            # LOOK ONLY: shows what is eating the disk
#   sudo bash disk-cleanup.sh clean # deletes the safe stuff listed below
#
# What "clean" removes:
#   * apt package cache            (/var/cache/apt/archives)
#   * system journal older than 3 days
#   * rotated / old log files (*.gz, *.old, debug.log.old)
#   * old build + backup folders in home dirs:
#       BACKUP-*  old-bin  txc-amd-*  /mnt/data/dump
#
# What it NEVER touches:
#   blocks, chainstate, MP_* omni databases, wallets, texitcoin.conf,
#   the running daemon. No restarts. No node downtime.
# ------------------------------------------------------------------
set -uo pipefail
MODE="${1:-look}"

hr() { printf '%s\n' "----------------------------------------------------------"; }
line() { printf '  %s\n' "$*"; }

hr; echo "  DISK CLEANUP  ($MODE)  $(hostname)  $(date -u '+%F %T UTC')"; hr

echo "== disk now =="
df -h / | awk 'NR==1||NR==2'
echo

echo "== 12 biggest folders =="
du -xhd2 / 2>/dev/null | sort -rh | head -n 12
echo

CANDIDATES=()
for p in /var/cache/apt/archives /mnt/data/dump; do
  [ -d "$p" ] && CANDIDATES+=("$p")
done
for home in /root /home/*; do
  [ -d "$home" ] || continue
  for g in "$home"/BACKUP-* "$home"/old-bin "$home"/txc-amd-*; do
    [ -e "$g" ] && CANDIDATES+=("$g")
  done
done

echo "== safe-to-delete items found =="
TOTAL=0
if [ "${#CANDIDATES[@]}" -eq 0 ]; then
  line "none found"
else
  for c in "${CANDIDATES[@]}"; do
    SZ=$(du -shx "$c" 2>/dev/null | awk '{print $1}')
    KB=$(du -skx "$c" 2>/dev/null | awk '{print $1}')
    TOTAL=$((TOTAL + ${KB:-0}))
    line "$SZ  $c"
  done
  line "-> about $((TOTAL / 1024)).$((( TOTAL % 1024 ) * 10 / 1024)) GB recoverable"
fi
echo

if [ "$MODE" != "clean" ]; then
  hr
  line "Nothing was changed. To actually clean up, run:"
  line "sudo bash /tmp/cleanup.sh clean"
  hr
  exit 0
fi

if [ "$(id -u)" -ne 0 ]; then
  line "Please run with sudo:  sudo bash /tmp/cleanup.sh clean"
  exit 1
fi

echo "== cleaning =="
apt-get clean >/dev/null 2>&1 && line "apt cache cleared"
journalctl --vacuum-time=3d >/dev/null 2>&1 && line "old system logs cleared"

find /var/log -type f \( -name '*.gz' -o -name '*.old' -o -name '*.[0-9]' \) -delete 2>/dev/null
line "rotated log files removed"

for d in /var/lib/texitcoind /root/.texitcoin /home/*/.texitcoin; do
  [ -d "$d" ] || continue
  find "$d" -maxdepth 2 -type f \( -name 'debug.log.old' -o -name 'debug-*.log' \) -delete 2>/dev/null
done
line "old node debug logs removed (current debug.log kept)"

for c in "${CANDIDATES[@]}"; do
  case "$c" in
    /var/cache/apt/archives) continue ;;
    */blocks|*/chainstate|*/wallets|*/.texitcoin) continue ;;
  esac
  rm -rf "$c" && line "deleted $c"
done

echo
echo "== disk after =="
df -h / | awk 'NR==1||NR==2'
hr
line "Done. The node was not stopped or modified."
hr
