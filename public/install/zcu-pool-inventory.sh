#!/usr/bin/env bash
# Read-only ZCU inventory of the mining-pool box.
#
# This script makes NO changes: it does not stop, restart, install, delete, or
# reconfigure anything, and it does not print the contents of any configuration
# file. It reports what is running so the ZCU merged-mining rehearsal can be
# planned against the real pool software.
#
# Run it as the normal pool user. Paste the whole output back.
set -Eeuo pipefail

echo "===== IDENTITY ====="
hostname 2>/dev/null || true
date -u '+%Y-%m-%d %H:%M:%S UTC'
if command -v lsb_release >/dev/null 2>&1; then
  lsb_release -d
else
  grep -m1 PRETTY_NAME /etc/os-release 2>/dev/null || true
fi
uname -m
echo "uptime: $(uptime 2>/dev/null || true)"

echo
echo "===== DISK AND MEMORY ====="
df -h / /home 2>/dev/null | head -5
free -h 2>/dev/null | head -3

echo
echo "===== ZCU / GETH PROCESSES ====="
# Full command lines reveal the daemon path, data directory and RPC port.
ps -eo pid,user,etime,args 2>/dev/null | grep -iE 'zcu|geth' | grep -v grep || echo "(no zcu/geth process found)"

echo
echo "===== LISTENING SOCKETS ====="
if command -v ss >/dev/null 2>&1; then
  ss -lntp 2>/dev/null | head -40
elif command -v netstat >/dev/null 2>&1; then
  netstat -lntp 2>/dev/null | head -40
else
  echo "(no ss or netstat available)"
fi

echo
echo "===== POOL SOFTWARE LOCATIONS ====="
for candidate in /home/ubuntu/yiimp /home/ubuntu/web /home/ubuntu /var/www /srv /opt; do
  [[ -d $candidate ]] || continue
  echo "-- $candidate"
  ls -1 "$candidate" 2>/dev/null | head -15
done

echo
echo "===== ZCU-NAMED FILES (names only, capped) ====="
for candidate in /home/ubuntu /var/www /srv /opt; do
  [[ -d $candidate ]] || continue
  find "$candidate" -xdev -maxdepth 4 -iname '*zcu*' 2>/dev/null | head -25
done | sort -u | head -40

echo
echo "===== ZCU BINARIES (names and sizes only) ====="
for candidate in /home/ubuntu /usr/local/bin /opt /srv; do
  [[ -d $candidate ]] || continue
  find "$candidate" -xdev -maxdepth 4 -type f \( -iname '*geth*' -o -iname '*zcu*' \) 2>/dev/null | head -20
done | sort -u | head -30

echo
echo "===== COIN CONFIG FILE PATHS (names only, contents NOT printed) ====="
for candidate in /home/ubuntu /var/www /srv /opt; do
  [[ -d $candidate ]] || continue
  find "$candidate" -xdev -maxdepth 4 -type f \( -name 'coins.php' -o -name 'config.php' -o -name '*.conf' \) 2>/dev/null | head -20
done | sort -u | head -30

echo
echo "===== SERVICES ====="
systemctl list-units --type=service --state=running --no-pager --no-legend 2>/dev/null | head -20 || echo "(systemctl unavailable or no permission)"

echo
echo "===== INVENTORY COMPLETE ====="
echo "Nothing was stopped, restarted, installed, deleted, or reconfigured."
echo "Paste this entire output back so the ZCU merged-mining rehearsal can be planned."
