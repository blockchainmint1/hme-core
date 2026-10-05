import type { NodeConfig } from "./types";
import { getChainSpec, zipFilename } from "./chains";

// Generates a "build the release zip from source" script.
// Designed for a clean Ubuntu 22.04 or 24.04 amd64 builder VM. Produces
// a zip with the same internal layout install.sh expects:
//   archive/artifacts/usr/local/bin/{daemond,cli,tx,wallet}
// so the resulting zip can be uploaded as a GitHub release asset and the
// existing installer picks it up unchanged.
export function generateBuildSh(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  if (spec.kind === "geth") {
    return generateZcuBuildSh(c);
  }
  return generateBitcoinBuildSh(c);
}

function generateZcuBuildSh(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  const g = spec.geth!;
  const root = c.zcuDataDir || g.root;
  const goVersion = g.goVersion;
  const commit = g.gethCommit;
  const repo = g.sourceRepo;

  return `#!/usr/bin/env bash
# ZCU (Zero Chill Units) — build-zcu-geth.sh
# Builds the go-ethereum fork from source on Ubuntu 22.04 / 24.04 (amd64).
# Output: ${root}/bin/geth
set -Eeuo pipefail

ZCU_ROOT="${root}"
GO_VERSION="${goVersion}"
REPO="${repo}"
COMMIT="${commit}"

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo bash build-zcu-geth.sh)" >&2; exit 1; }

log() { printf "\\033[1;36m[zcu-build]\\033[0m %s\\n" "$*"; }

apt-get update -y
apt-get install -y --no-install-recommends git build-essential curl ca-certificates jq

# Go toolchain
if ! /usr/local/go/bin/go version 2>/dev/null | grep -q "go$GO_VERSION"; then
  curl -fsSL "https://go.dev/dl/go$GO_VERSION.linux-amd64.tar.gz" -o /tmp/go.tgz
  rm -rf /usr/local/go
  tar -C /usr/local -xzf /tmp/go.tgz
fi
export PATH=/usr/local/go/bin:$PATH
go version

mkdir -p "$ZCU_ROOT/source" "$ZCU_ROOT/bin"
cd "$ZCU_ROOT/source"
if [[ ! -d zcu-geth/.git ]]; then
  git clone "$REPO" zcu-geth
fi
cd zcu-geth
git remote set-url origin "$REPO"
git fetch --force origin "$COMMIT"
git checkout --detach --force FETCH_HEAD
[[ "$(git rev-parse HEAD)" == "$COMMIT" ]] || { echo "Expected commit $COMMIT but checked out $(git rev-parse HEAD)" >&2; exit 1; }

# Swapfile for low-RAM builders
MEM_GB=$(awk '/MemTotal/ {printf "%d", $2/1048576}' /proc/meminfo)
if (( MEM_GB < 8 )) && ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
fi

make geth
install -m 0755 build/bin/geth "$ZCU_ROOT/bin/geth"
"$ZCU_ROOT/bin/geth" version

echo "Built geth -> $ZCU_ROOT/bin/geth"
`;
}

function generateBitcoinBuildSh(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  const tag = c.releaseTag.trim() || ""; // empty => latest tag from GitHub
  const tagL = spec.shortLower;
  const tagU = spec.short;
  const zipPrefix = spec.zipPrefix;
  const sampleZip = zipFilename(spec, tag || "vX.Y.Z");

  return `#!/usr/bin/env bash
# ${tagU} Node-Spinner-Upper — build.sh
# Builds ${spec.displayName} (${tagU}) from source on a fresh Ubuntu 22.04/24.04
# amd64 box and packages the binaries into a release zip matching the layout
# install.sh expects (archive/artifacts/usr/local/bin/...).
#
# Output: ./${sampleZip}
#
# Upload it as a GitHub release asset under https://github.com/${spec.releaseRepo}
# and the existing installer (Tag mode / Install-latest mode) will find it.
set -euo pipefail

REPO="${spec.releaseRepo}"
RELEASE_TAG="${tag}"   # leave blank to build the newest tag in the repo
SRC_DIR="\${SRC_DIR:-$HOME/${spec.binPrefix}-src}"
OUT_DIR="\${OUT_DIR:-$PWD}"
# Auto-pick JOBS conservatively. The compile phase can parallelize, but the
# final links can spike >2GB each; on small boxes, too much -j can OOM-kill
# sshd/cloud console and boot you off the machine.
_cpus=$(nproc 2>/dev/null || echo 2)
_mem_kb=$(awk '/MemTotal/ {print $2}' /proc/meminfo 2>/dev/null || echo 2000000)
_mem_gb=$(( _mem_kb / 1024 / 1024 ))
_jobs_by_mem=$(( _mem_gb / 2 ))
[[ "$_jobs_by_mem" -lt 1 ]] && _jobs_by_mem=1
_auto_jobs=$_cpus
[[ "$_jobs_by_mem" -lt "$_cpus" ]] && _auto_jobs=$_jobs_by_mem
[[ "$_mem_gb" -lt 4 ]] && _auto_jobs=1
JOBS="\${JOBS:-$_auto_jobs}"

log()  { printf "\\033[1;36m[${tagL}-build]\\033[0m %s\\n" "$*"; }
warn() { printf "\\033[1;33m[${tagL}-build]\\033[0m %s\\n" "$*"; }

LOG_DIR="\${LOG_DIR:-$HOME/${spec.binPrefix}-build-logs}"
mkdir -p "$LOG_DIR"
BUILD_LOG="\${BUILD_LOG:-$LOG_DIR/${tagL}-build-$(date -u +%Y%m%dT%H%M%SZ).log}"
RESOURCE_LOG="\${RESOURCE_LOG:-$LOG_DIR/${tagL}-resources-$(date -u +%Y%m%dT%H%M%SZ).log}"
ln -sfn "$BUILD_LOG" "$LOG_DIR/latest.log"
ln -sfn "$RESOURCE_LOG" "$LOG_DIR/latest-resources.log"

_script_source="\${BASH_SOURCE[0]:-$0}"
SCRIPT_PATH="$(readlink -f "$_script_source" 2>/dev/null || realpath "$_script_source" 2>/dev/null || echo "$_script_source")"
_can_reexec=1
if [[ ! -f "$SCRIPT_PATH" || ! -r "$SCRIPT_PATH" ]]; then
  _can_reexec=0
fi
case "$SCRIPT_PATH" in
  */bash|*/sh|*/env) _can_reexec=0 ;;
esac
if [[ "$_can_reexec" == "1" ]] && ! head -n 8 "$SCRIPT_PATH" 2>/dev/null | grep -q 'Node-Spinner-Upper — build.sh'; then
  _can_reexec=0
fi
# Auto-detach by default so an SSH/console disconnect can't kill the build.
# Opt out with FOREGROUND_BUILD=1 (e.g. when already inside tmux/screen or for debugging).
_should_detach=1
[[ "\${FOREGROUND_BUILD:-0}" == "1" ]] && _should_detach=0
[[ "\${DETACH_BUILD:-}" == "0" ]] && _should_detach=0
[[ -n "\${TMUX:-}" || -n "\${STY:-}" ]] && _should_detach=0
[[ "\${BUILD_DETACHED_CHILD:-0}" == "1" ]] && _should_detach=0
if [[ "$_should_detach" == "1" && "$_can_reexec" == "1" ]]; then
  _detach_cmd=(nohup)
  command -v setsid >/dev/null 2>&1 && _detach_cmd+=(setsid)
  "\${_detach_cmd[@]}" env BUILD_DETACHED_CHILD=1 BUILD_LOG="$BUILD_LOG" RESOURCE_LOG="$RESOURCE_LOG" LOG_DIR="$LOG_DIR" JOBS="$JOBS" SRC_DIR="$SRC_DIR" OUT_DIR="$OUT_DIR" bash "$SCRIPT_PATH" "$@" > /dev/null 2>&1 < /dev/null &
  _bg_pid=$!
  disown "$_bg_pid" 2>/dev/null || true
  echo ""
  echo "============================================================"
  echo " ${tagU} build started in background (PID $_bg_pid)"
  echo " Disconnect-proof: SSH drops will NOT kill the build."
  echo ""
  echo " Log dir:       $LOG_DIR"
  echo ""
  echo " COPY/PASTE COMMANDS:"
  echo "   tail -n 200 -f $LOG_DIR/latest.log"
  echo "   tail -n 200 $BUILD_LOG"
  echo "   tail -n 120 -f $LOG_DIR/latest-resources.log"
  echo "   ps -p $_bg_pid -o pid,etime,cmd"
  echo "   ls -la $LOG_DIR"
  echo ""
  echo " Check running: ps -p $_bg_pid -o pid,etime,cmd"
  echo " To run in foreground instead: FOREGROUND_BUILD=1 bash $SCRIPT_PATH"
  echo "============================================================"
  exit 0
elif [[ "$_should_detach" == "1" ]]; then
  warn "Auto-detach skipped: this build was not launched from a saved build.sh file."
  warn "Save/download build.sh first, then run: bash build.sh"
  warn "Continuing in foreground with logging enabled."
fi

if [[ "\${BUILD_DETACHED_CHILD:-0}" == "1" ]]; then
  exec >> "$BUILD_LOG" 2>&1
else
  exec > >(tee -a "$BUILD_LOG") 2>&1
fi
trap '' HUP
log "Logging to $BUILD_LOG"
log "Resource snapshots: $RESOURCE_LOG"
if [[ "\${BUILD_DETACHED_CHILD:-0}" != "1" && -z "\${TMUX:-}" && -z "\${STY:-}" ]]; then
  warn "Running in FOREGROUND mode — SSH disconnect WILL kill this build."
  warn "If dropped, reconnect and copy/paste: tail -n 200 $LOG_DIR/latest.log"
  warn "Current log copy/paste: tail -n 200 $BUILD_LOG"
fi

MONITOR_PID=""
dump_diagnostics() {
  local rc="$1"
  warn "Build exited with status $rc — collecting diagnostics"
  log "Last resource snapshots:"
  tail -n 160 "$RESOURCE_LOG" 2>/dev/null || true
  log "Recent kernel OOM/crash messages:"
  (dmesg -T 2>/dev/null || \${SUDO:-} journalctl -k -b --no-pager 2>/dev/null || true) \
    | grep -Ei 'out of memory|oom|killed process|segfault|cc1plus|collect2|ld|g\\+\\+|make' \
    | tail -n 120 || true
  log "Recent SSH/session messages:"
  \${SUDO:-} journalctl -u ssh -u sshd -b --no-pager -n 120 2>/dev/null || true
  log "Full build log: $BUILD_LOG"
  log "Full resource log: $RESOURCE_LOG"
}
start_resource_monitor() {
  (
    while true; do
      {
        echo ""
        echo "=== $(date -u '+%Y-%m-%dT%H:%M:%SZ') ==="
        free -h || true
        swapon --show || true
        df -h / "$OUT_DIR" "$SRC_DIR" 2>/dev/null || true
        ps -eo pid,ppid,%mem,%cpu,rss,stat,comm,args --sort=-rss | head -n 16 || true
      } >> "$RESOURCE_LOG" 2>&1
      sleep 30
    done
  ) &
  MONITOR_PID=$!
}
on_exit() {
  local rc=$?
  if [[ -n "$MONITOR_PID" ]]; then
    kill "$MONITOR_PID" >/dev/null 2>&1 || true
    wait "$MONITOR_PID" 2>/dev/null || true
  fi
  if [[ "$rc" -ne 0 ]]; then
    dump_diagnostics "$rc"
  else
    log "Build completed successfully. Full log: $BUILD_LOG"
  fi
  exit "$rc"
}
trap on_exit EXIT
start_resource_monitor

# --- Preflight ------------------------------------------------------------
if [[ ! -r /etc/os-release ]]; then
  echo "Cannot read /etc/os-release — this script targets Ubuntu 22.04/24.04." >&2
  exit 1
fi
# shellcheck disable=SC1091
. /etc/os-release
[[ "\${ID:-}" == "ubuntu" ]] || { echo "Unsupported distro: \${ID:-unknown}"; exit 1; }
case "\${VERSION_ID:-}" in
  22.04|24.04) UBUNTU_TAG="ubuntu\${VERSION_ID%%.*}";;
  *) echo "Unsupported Ubuntu version: \${VERSION_ID}"; exit 1;;
esac
ARCH="$(dpkg --print-architecture)"
[[ "$ARCH" == "amd64" ]] || { echo "Unsupported arch: $ARCH (amd64 only)"; exit 1; }
log "Detected Ubuntu $VERSION_ID / $ARCH — building for $UBUNTU_TAG"

SUDO=""
if [[ $EUID -ne 0 ]]; then
  command -v sudo >/dev/null 2>&1 || { echo "Need sudo or run as root."; exit 1; }
  SUDO="sudo"
fi

# Prevent accidental overlapping builds from previous failed/disconnected runs.
# If this trips, check with: ps -eo pid,ppid,cmd | grep -E '(make|g\\+\\+|ld|${spec.binPrefix}-src)'
exec 9>"\${TMPDIR:-/tmp}/${tagL}-build.lock"
flock -n 9 || { echo "Another ${tagU} build appears to still be running. Stop it or wait, then rerun." >&2; exit 1; }
if [[ -d "$SRC_DIR" ]]; then
  _stuck_pids=()
  for _proc in /proc/[0-9]*; do
    _pid="\${_proc##*/}"
    [[ "$_pid" == "$$" ]] && continue
    _cwd=$(readlink "$_proc/cwd" 2>/dev/null || true)
    [[ "$_cwd" == "$SRC_DIR"* ]] && _stuck_pids+=("$_pid")
  done
  if [[ "\${#_stuck_pids[@]}" -gt 0 ]]; then
    warn "Found previous build process(es) still running under $SRC_DIR: \${_stuck_pids[*]}"
    ps -o pid,ppid,stat,cmd -p "$(IFS=,; echo "\${_stuck_pids[*]}")" || true
    echo "Stop those stale jobs first, for example: sudo kill \${_stuck_pids[*]}" >&2
    exit 1
  fi
fi

# --- Ensure swap exists ---------------------------------------------------
# Linking bitcoind can spike >2GB RAM per job. Without swap, a small VPS will
# OOM-kill processes — often sshd — and boot you off the box mid-build.
_swap_kb=$(awk '/SwapTotal/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)
_swap_gb=$(( _swap_kb / 1024 / 1024 ))
_need_swap_gb=4
if [[ "$_mem_gb" -lt 4 || "$_swap_gb" -lt "$_need_swap_gb" ]]; then
  log "Ensuring swap is active: ram=\${_mem_gb}GB current_swap=\${_swap_gb}GB target=\${_need_swap_gb}GB"
  if [[ -f /swapfile && ! -s /swapfile ]]; then
    warn "Existing /swapfile is empty from a previous failed run — rebuilding it"
    $SUDO rm -f /swapfile
  fi
  if [[ -f /swapfile ]]; then
    _swapfile_bytes=$(stat -c '%s' /swapfile 2>/dev/null || echo 0)
    _swapfile_gb=$(( _swapfile_bytes / 1024 / 1024 / 1024 ))
    if [[ "$_swapfile_gb" -lt "$_need_swap_gb" ]]; then
      warn "Existing /swapfile is only \${_swapfile_gb}GB — rebuilding it"
      $SUDO swapoff /swapfile >/dev/null 2>&1 || true
      $SUDO rm -f /swapfile
    fi
  fi
  if [[ ! -f /swapfile ]]; then
    $SUDO fallocate -l \${_need_swap_gb}G /swapfile 2>/dev/null \\
      || $SUDO dd if=/dev/zero of=/swapfile bs=1M count=$(( _need_swap_gb * 1024 )) status=progress
    $SUDO chmod 600 /swapfile
    $SUDO mkswap /swapfile >/dev/null
  fi
  if ! $SUDO swapon /swapfile 2>/dev/null; then
    warn "Existing /swapfile is not usable — rebuilding it"
    $SUDO swapoff /swapfile >/dev/null 2>&1 || true
    $SUDO rm -f /swapfile
    $SUDO fallocate -l \${_need_swap_gb}G /swapfile 2>/dev/null \
      || $SUDO dd if=/dev/zero of=/swapfile bs=1M count=$(( _need_swap_gb * 1024 )) status=progress
    $SUDO chmod 600 /swapfile
    $SUDO mkswap /swapfile >/dev/null
    $SUDO swapon /swapfile
  fi
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | $SUDO tee -a /etc/fstab >/dev/null
  $SUDO sysctl -w vm.swappiness=10 >/dev/null || true
  _swap_kb=$(awk '/SwapTotal/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)
  _swap_gb=$(( _swap_kb / 1024 / 1024 ))
fi
log "Build resources: cpus=$_cpus ram=\${_mem_gb}GB swap=\${_swap_gb}GB -> JOBS=$JOBS"

# Make the OOM-killer prefer THIS shell (and its children: make/gcc/ld) over
# sshd, so a runaway link kills the build, not your session.
if [[ -w /proc/self/oom_score_adj ]]; then
  echo 800 > /proc/self/oom_score_adj || true
fi
if [[ -n "\${SSH_CONNECTION:-}" ]]; then
  for _p in $(pgrep -u "$(id -u)" sshd 2>/dev/null || true); do
    if [[ -w "/proc/$_p/oom_score_adj" ]]; then
      echo -900 > "/proc/$_p/oom_score_adj" 2>/dev/null || true
    fi
  done
fi

# --- Build deps (Bitcoin-style autotools build) ---------------------------
log "Installing build dependencies"
export DEBIAN_FRONTEND=noninteractive
$SUDO apt-get -o DPkg::Lock::Timeout=1800 update -y
$SUDO apt-get -o DPkg::Lock::Timeout=1800 install -y --no-install-recommends \
  build-essential libtool autotools-dev automake pkg-config bsdmainutils \
  python3 git curl ca-certificates zip unzip \
  libssl-dev libevent-dev libboost-dev \
  libboost-system-dev libboost-filesystem-dev libboost-thread-dev \
  libsqlite3-dev libzmq3-dev libfmt-dev libdb-dev libdb++-dev

# --- Fetch source at tag --------------------------------------------------
if [[ -z "$RELEASE_TAG" ]]; then
  log "No tag pinned — resolving newest tag from $REPO"
  RELEASE_TAG=$(curl -fsSL "https://api.github.com/repos/$REPO/tags?per_page=1" \\
    | grep -m1 '"name"' | sed -E 's/.*"name": *"([^"]+)".*/\\1/')
  [[ -n "$RELEASE_TAG" ]] || { echo "Could not resolve latest tag"; exit 1; }
fi
log "Building tag $RELEASE_TAG"

if [[ ! -d "$SRC_DIR/.git" ]]; then
  log "Cloning $REPO -> $SRC_DIR"
  git clone --filter=blob:none "https://github.com/$REPO.git" "$SRC_DIR"
fi
cd "$SRC_DIR"
git fetch --tags --force origin
git checkout --force "$RELEASE_TAG"
git clean -fdx
# Partial clones (--filter=blob:none) leave the index stat-dirty, which makes
# genbuild.sh stamp the version as "-dirty" even on a pristine tree. Refresh
# the index so git diff-index sees the real (clean) state.
git update-index -q --refresh >/dev/null 2>&1 || true
git status --porcelain >/dev/null 2>&1 || true

# --- Configure + compile --------------------------------------------------
log "Running autogen"
./autogen.sh
log "Configuring (--disable-tests --disable-bench, no GUI)"
CONFIGURE_FLAGS=(
  --disable-tests
  --disable-bench
  --disable-gui-tests
  --without-gui
  --with-incompatible-bdb
  --enable-hardening
)
# Public release zips never carry mining RPCs (getblocktemplate etc.).
# Mining builds are produced privately and never uploaded: run with MINING=1.
if [[ "\${MINING:-0}" == "1" ]]; then
  log "MINING=1 — private mining build, NEVER upload this zip"
else
  CONFIGURE_FLAGS+=(--enable-feature="block-all-mining")
fi
if ! ./configure "\${CONFIGURE_FLAGS[@]}"; then
  warn "Configure failed — showing the useful tail of config.log now"
  if [[ -f config.log ]]; then
    tail -n 240 config.log || true
    warn "Copy/paste after reconnect to inspect the configure failure:"
    echo "  tail -n 240 $SRC_DIR/config.log"
    echo "  grep -nEi 'error:|fatal|not found|missing|Berkeley|BDB|db_cxx|boost|ssl|event|sqlite|zmq' $SRC_DIR/config.log | tail -n 80"
  else
    warn "No config.log was created. Copy/paste after reconnect:"
    echo "  cd $SRC_DIR && ./autogen.sh && ./configure --disable-tests --disable-bench --disable-gui-tests --without-gui --with-incompatible-bdb --enable-hardening"
  fi
  exit 1
fi

# configure rewrites a tracked Windows-installer file
# (src/omnicore/res/omnicore-setup-win.nsi). genbuild.sh then sees a modified
# tracked file and stamps the version "-dirty". Put tracked files back before
# compiling so the version string comes out clean.
log "Restoring tracked files touched by configure (keeps the version stamp clean)"
git diff --name-only | while IFS= read -r _f; do log "  restoring $_f"; git checkout -- "$_f" || true; done
git update-index -q --refresh >/dev/null 2>&1 || true
rm -f src/obj/build.h

log "Compiling with -j$JOBS — this takes a while on small boxes"
make -j"$JOBS"
make -C src strip || true
_built_ver=$(src/texitcoind --version 2>/dev/null | head -1 || true)
log "Built version: $_built_ver"
case "$_built_ver" in
  *-dirty*) warn "Version still says -dirty. Tracked changes:"; git status --porcelain --untracked-files=no || true ;;
esac

# --- Stage binaries in the layout install.sh expects ---------------------
STAGE="$(mktemp -d)"
ART="$STAGE/archive/artifacts/usr/local/bin"
mkdir -p "$ART"

# Map each expected binary to possible upstream names. Many Bitcoin forks
# never rename the build outputs, so we fall back to bitcoin-* names and
# rename on stage so the installer always sees the spec names.
stage_bin() {
  local target="$1"; shift
  local candidate
  for candidate in "$@"; do
    if [[ -x "src/$candidate" ]]; then
      install -m 0755 "src/$candidate" "$ART/$target"
      if [[ "$candidate" == "$target" ]]; then
        log "  packaged $target"
      else
        log "  packaged $target (from src/$candidate)"
      fi
      return 0
    fi
  done
  warn "  missing $target — tried: $*"
  return 1
}

# Fallback candidates cover forks that strip the "coin" suffix
# (e.g. iskanderd / iskander-cli) or never rename from bitcoin-*.
_alt_prefix="${spec.binPrefix}"
_alt_short="\${_alt_prefix%coin}"
stage_bin "${spec.daemonBin}" "${spec.daemonBin}" "\${_alt_short}d"      "bitcoind"      || true
stage_bin "${spec.cliBin}"    "${spec.cliBin}"    "\${_alt_short}-cli"   "bitcoin-cli"   || true
stage_bin "${spec.txBin}"     "${spec.txBin}"     "\${_alt_short}-tx"    "bitcoin-tx"    || true
stage_bin "${spec.walletBin}" "${spec.walletBin}" "\${_alt_short}-wallet" "bitcoin-wallet" || true

# If nothing matched, dump everything executable in src/ to help diagnose.
if [[ -z "$(ls -A "$ART" 2>/dev/null)" ]]; then
  warn "No expected binaries found. Executables present in src/:"
  find src -maxdepth 2 -type f -executable -printf '    %p\\n' 2>/dev/null | sort | while IFS= read -r line; do warn "$line"; done
  warn "Nothing was staged — aborting before producing an empty zip."
  exit 1
fi

if [[ "\${MINING:-0}" == "1" ]]; then
  ZIP_NAME="txc-MINING-PRIVATE-amd-\${UBUNTU_TAG}-\${RELEASE_TAG}.zip"
else
  ZIP_NAME="${zipPrefix}-\${UBUNTU_TAG}-\${RELEASE_TAG}.zip"
fi
mkdir -p "$OUT_DIR"
(cd "$STAGE" && zip -qr "$OUT_DIR/$ZIP_NAME" archive)
rm -rf "$STAGE"

log "Wrote $OUT_DIR/$ZIP_NAME"
log ""
log "Next steps:"
log "  1) Sanity-check:  unzip -l $OUT_DIR/$ZIP_NAME"
log "  2) Upload as a release asset:"
log "       gh release upload $RELEASE_TAG $OUT_DIR/$ZIP_NAME --repo $REPO"
log "     (or create the release first:  gh release create $RELEASE_TAG --repo $REPO --generate-notes)"
log "  3) Back in Node-Spinner-Upper, switch install mode to 'Specific tag' = $RELEASE_TAG"
log "     and the installer will pull this exact zip."
`;
}
