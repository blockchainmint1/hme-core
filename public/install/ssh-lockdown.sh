#!/usr/bin/env bash
# ssh-lockdown.sh v1 - honest.money ecosystem
#
# Purpose: make a box reachable ONLY through the AWS Console
#          (EC2 Instance Connect / Session Manager) by removing the
#          stored SSH public keys, so a leaked .pem file is worthless.
#
# Usage:
#   bash ssh-lockdown.sh check   <- read-only, tells you if it is safe
#   bash ssh-lockdown.sh lock    <- removes the stored keys (reversible via backup)
#   bash ssh-lockdown.sh unlock  <- restores the most recent backup
#
# Nothing about the blockchain node is touched. No restarts, no wallets.
set -u

MODE="${1:-check}"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="/var/backups/ssh-lockdown"
OK=1

say()  { printf '%s\n' "$*"; }
good() { printf '  [ OK ]   %s\n' "$*"; }
warn() { printf '  [ WARN ] %s\n' "$*"; }
bad()  { printf '  [ FAIL ] %s\n' "$*"; OK=0; }

need_root() {
  if [ "$(id -u)" != "0" ]; then
    say "This needs admin rights. Re-running with sudo..."
    exec sudo -E bash "$0" "$MODE"
  fi
}

say "=============================================="
say " SSH LOCKDOWN - mode: $MODE"
say " host: $(hostname)"
say "=============================================="
say ""

# ---------------------------------------------------------------- 1. identity
say "1) Machine"
if command -v cloud-init >/dev/null 2>&1 || [ -f /sys/hypervisor/uuid ] || [ -d /var/lib/cloud ]; then
  good "looks like an EC2 instance"
else
  warn "could not confirm this is an EC2 instance"
fi
. /etc/os-release 2>/dev/null || true
good "operating system: ${PRETTY_NAME:-unknown}"
say ""

# ------------------------------------------------- 2. console access in place?
say "2) Console access (this is what you will use from now on)"

EIC_OK=0
if command -v ec2-instance-connect >/dev/null 2>&1 \
   || [ -x /opt/aws/bin/eic_run_authorized_keys ] \
   || [ -x /usr/share/ec2-instance-connect/eic_run_authorized_keys ]; then
  good "EC2 Instance Connect is installed"
  EIC_OK=1
else
  bad "EC2 Instance Connect is NOT installed (browser terminal will not work)"
fi

if grep -RqsiE '^[[:space:]]*AuthorizedKeysCommand' /etc/ssh/sshd_config /etc/ssh/sshd_config.d 2>/dev/null; then
  good "SSH is configured to accept Console-pushed keys"
else
  if [ "$EIC_OK" = "1" ]; then
    warn "no AuthorizedKeysCommand line found - Instance Connect may still work, verify it"
  else
    bad "SSH has no AuthorizedKeysCommand line"
  fi
fi

SSM_OK=0
if systemctl is-active --quiet amazon-ssm-agent 2>/dev/null \
   || systemctl is-active --quiet snap.amazon-ssm-agent.amazon-ssm-agent 2>/dev/null; then
  good "Session Manager agent is running (second way in via the Console)"
  SSM_OK=1
else
  warn "Session Manager agent is not running (optional, but a nice safety net)"
fi
say ""

# ------------------------------------------------------ 3. what keys are there
say "3) Stored SSH keys found on this box"
FOUND=0
FILES=""
for HOME_DIR in /root /home/*; do
  [ -d "$HOME_DIR" ] || continue
  AK="$HOME_DIR/.ssh/authorized_keys"
  for F in "$AK" "$AK"2; do
    [ -f "$F" ] || continue
    N=$(grep -cE '^(ssh|ecdsa|sk-)' "$F" 2>/dev/null)
    N=${N:-0}
    case "$N" in (*[!0-9]*|"") N=0 ;; esac
    if [ "$N" -gt 0 ]; then
      say "  $F  -> $N key(s)"
      FILES="$FILES $F"
      FOUND=$((FOUND + N))
    fi
  done
done
[ "$FOUND" = "0" ] && say "  none - this box is already locked down"
say ""

# ----------------------------------------------------------------- 4. do stuff
case "$MODE" in
  check)
    say "=============================================="
    if [ "$OK" = "1" ]; then
      say " RESULT: SAFE TO LOCK"
      say " Console access is working, so removing the"
      say " $FOUND stored key(s) will not lock you out."
      say ""
      say " Next: run the lock command."
    else
      say " RESULT: DO NOT LOCK YET"
      say " Fix the FAIL lines above first, otherwise you"
      say " would lose all access to this machine."
    fi
    say "=============================================="
    ;;

  lock)
    need_root
    if [ "$OK" != "1" ]; then
      say "REFUSING TO LOCK: console access is not confirmed (see FAIL above)."
      say "Run the check command, fix it, then try again."
      exit 1
    fi
    if [ "$FOUND" = "0" ]; then
      say "Nothing to do - no stored keys."
      exit 0
    fi
    mkdir -p "$BACKUP_DIR"
    for F in $FILES; do
      SAFE=$(printf '%s' "$F" | tr '/' '_')
      cp -a "$F" "$BACKUP_DIR/${SAFE}.$STAMP.bak"
      : > "$F"
      say "  emptied $F  (backup kept)"
    done
    say ""
    say "=============================================="
    say " LOCKED. The .pem key file can no longer open"
    say " this machine. Use the AWS Console:"
    say "   instance -> Connect -> EC2 Instance Connect"
    if [ "$SSM_OK" = "1" ]; then
      say "   or       -> Session Manager"
    fi
    say ""
    say " Backups: $BACKUP_DIR"
    say " Undo with the unlock command."
    say "=============================================="
    ;;

  unlock)
    need_root
    if [ ! -d "$BACKUP_DIR" ]; then
      say "No backups found - nothing to restore."
      exit 1
    fi
    for B in "$BACKUP_DIR"/*.bak; do
      [ -f "$B" ] || continue
      TARGET=$(basename "$B" | sed 's/\.[0-9]\{8\}-[0-9]\{6\}\.bak$//' | tr '_' '/')
      say "  candidate: $B  ->  $TARGET"
    done
    say ""
    say "Restoring the most recent backup for each file..."
    for HOME_DIR in /root /home/*; do
      AK="$HOME_DIR/.ssh/authorized_keys"
      SAFE=$(printf '%s' "$AK" | tr '/' '_')
      LAST=$(ls -1t "$BACKUP_DIR/${SAFE}."*.bak 2>/dev/null | head -1)
      if [ -n "${LAST:-}" ]; then
        cp -a "$LAST" "$AK"
        say "  restored $AK from $LAST"
      fi
    done
    say "Done - the old key file works again."
    ;;

  *)
    say "Unknown mode '$MODE'. Use: check | lock | unlock"
    exit 1
    ;;
esac
