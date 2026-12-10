import type { NodeConfig } from "./types";
import { getChainSpec, releaseUrl, zipFilename } from "./chains";
import { releaseVerificationSh } from "./security";
import { ZCU_RELEASE } from "./zcu";

export function generateUpdateSh(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  if (spec.kind === "geth") {
    return generateZcuUpdateSh(c);
  }
  return generateBitcoinUpdateSh(c);
}

function generateZcuUpdateSh(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  const g = spec.geth;
  if (!g) throw new Error("Missing ZCU configuration");
  const root = c.zcuDataDir || g.root;

  return `#!/usr/bin/env bash
# ZCU (Zero Chill Units) Node-Spinner-Upper — update.sh
# Installs the exact audited release with checksum verification and rollback.
# The datadir, genesis, wallet files and service settings are left untouched.
set -Eeuo pipefail

ZCU_ROOT="${root}"
SERVICE="${g.service}"
RELEASE_URL="${ZCU_RELEASE.url}"
RELEASE_SHA256="${ZCU_RELEASE.sha256}"

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo bash update-zcu-geth.sh)" >&2; exit 1; }
log() { printf "\\033[1;36m[zcu-update]\\033[0m %s\\n" "$*"; }
mkdir -p "$ZCU_ROOT/bin"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
curl -fL --retry 3 "$RELEASE_URL" -o "$TMP/geth"
printf '%s  %s\n' "$RELEASE_SHA256" "$TMP/geth" | sha256sum -c -
VERSION_OUTPUT=$("$TMP/geth" version)
grep -q 'Version: 1.10.26-zcu-review2' <<<"$VERSION_OUTPUT"
grep -q 'Git Commit: a73df0087d8175b743e42a71a3b95533cea1f7fc' <<<"$VERSION_OUTPUT"

BACKUP="$ZCU_ROOT/bin/geth.pre-${ZCU_RELEASE.tag}-$(date -u +%Y%m%dT%H%M%SZ)"
[[ ! -x "$ZCU_ROOT/bin/geth" ]] || cp -a "$ZCU_ROOT/bin/geth" "$BACKUP"
install -m 0755 "$TMP/geth" "$ZCU_ROOT/bin/geth.new"
printf '%s  %s\n' "$RELEASE_SHA256" "$ZCU_ROOT/bin/geth.new" | sha256sum -c -
mv -f "$ZCU_ROOT/bin/geth.new" "$ZCU_ROOT/bin/geth"
if ! systemctl restart "$SERVICE" || ! systemctl is-active --quiet "$SERVICE"; then
  [[ ! -f "$BACKUP" ]] || install -m 0755 "$BACKUP" "$ZCU_ROOT/bin/geth"
  systemctl restart "$SERVICE" || true
  echo 'Update failed; the previous binary was restored.' >&2
  exit 1
fi
printf '%s\n' "$VERSION_OUTPUT"
echo 'Update complete; chain data and service settings were not changed.'
`;
}

function generateBitcoinUpdateSh(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  const PINNED_URL = releaseUrl(spec, spec.pinnedVersion);
  const PINNED_ZIP = zipFilename(spec, spec.pinnedVersion);
  const tagL = spec.shortLower;
  const customUrl = c.customZipUrl.trim();
  const tag = c.releaseTag.trim();
  const mode = customUrl ? "custom" : tag ? "tag" : c.installLatest ? "latest" : "pinned";

  const header =
    mode === "custom"
      ? `# Release mode: CUSTOM ZIP URL
# Downloads the exact zip you pasted into the spinner. No GitHub API call,
# no version resolution — whatever bytes live at that URL get installed.
# URL: ${customUrl}`
      : mode === "tag"
      ? `# Release mode: SPECIFIC TAG (${tag})
# Resolves the GitHub Release for tag '${tag}' at run time and grabs its
# matching ubuntu22/ubuntu24 .zip asset. Fails loudly if the tag has no
# matching asset — no silent fallback.`
      : mode === "latest"
        ? `# Release mode: LATEST FROM GITHUB
# Queries the GitHub Releases API at run time and picks the newest release
# (including pre-releases) that has a matching ubuntu22/ubuntu24 .zip asset.`
        : `# Release mode: PINNED (${spec.pinnedVersion})
# Downloads the exact zip the spinner was built against. No GitHub API call,
# no version drift — same bytes every time you run this script.`;

  const resolveBlock =
    mode === "custom"
      ? `# --- Custom zip URL (no GitHub API call) ------------------------------
RELEASE_URL="${customUrl}"
ZIP_NAME="\$(basename "\$RELEASE_URL" | sed 's/[?#].*//')"
[[ "\$ZIP_NAME" == *.zip ]] || ZIP_NAME="${tagL}-custom.zip"
log "Custom zip: \$ZIP_NAME"`
      : mode === "tag"
      ? `# --- Resolve release for tag ${tag} -----------------------------------
RELEASE_TAG="${tag}"
log "Fetching release \$RELEASE_TAG from ${spec.releaseRepo}"
RJ=\$(curl -fsSL -H "Accept: application/vnd.github+json" \\
  "https://api.github.com/repos/${spec.releaseRepo}/releases/tags/\$RELEASE_TAG") \\
  || { echo "Could not fetch tag \$RELEASE_TAG from ${spec.releaseRepo}" >&2; exit 1; }
RESOLVED=\$(printf '%s' "\$RJ" | jq -r --arg tag "\$UBUNTU_TAG" '
  (.assets[]? | select(.name | test("\\(\$tag).*\\\\.zip$"))) as \$a
  | {url: \$a.browser_download_url, asset: \$a.name}' | head -n1)
[[ -n "\$RESOLVED" ]] || { echo "Tag \$RELEASE_TAG has no \$UBUNTU_TAG .zip asset" >&2; exit 1; }
RELEASE_URL=\$(printf '%s' "\$RESOLVED" | jq -r '.url')
ZIP_NAME=\$(printf '%s' "\$RESOLVED" | jq -r '.asset')
log "Resolved \$RELEASE_TAG -> \$ZIP_NAME"`
      : mode === "latest"
        ? `# --- Resolve newest release with a matching asset ---------------------
log "Querying ${spec.releaseRepo} for newest release with a \$UBUNTU_TAG asset"
RJ=\$(curl -fsSL -H "Accept: application/vnd.github+json" \\
  "https://api.github.com/repos/${spec.releaseRepo}/releases?per_page=20") \\
  || { echo "GitHub API unreachable" >&2; exit 1; }
RESOLVED=\$(printf '%s' "\$RJ" | jq -r --arg tag "\$UBUNTU_TAG" '
  [.[] | . as \$r | (.assets[]? | select(.name | test("\\(\$tag).*\\\\.zip$"))) as \$a
    | {tag: \$r.tag_name, prerelease: \$r.prerelease,
       url: \$a.browser_download_url, asset: \$a.name}] | first // empty')
[[ -n "\$RESOLVED" && "\$RESOLVED" != "null" ]] \\
  || { echo "No \$UBUNTU_TAG asset found in recent releases" >&2; exit 1; }
RELEASE_URL=\$(printf '%s' "\$RESOLVED" | jq -r '.url')
ZIP_NAME=\$(printf '%s' "\$RESOLVED" | jq -r '.asset')
RTAG=\$(printf '%s' "\$RESOLVED" | jq -r '.tag')
RPRE=\$(printf '%s' "\$RESOLVED" | jq -r '.prerelease')
log "Resolved \$RTAG -> \$ZIP_NAME\$([[ \$RPRE == true ]] && echo ' [pre-release]' || true)"`
        : `# --- Pinned release (no GitHub API call) ------------------------------
ZIP_NAME="${spec.zipPrefix}-$UBUNTU_TAG-${spec.pinnedVersion}.zip"
RELEASE_URL="https://github.com/${spec.releaseRepo}/releases/download/${spec.pinnedVersion}/$ZIP_NAME"
log "Pinned release ${spec.pinnedVersion} (\$ZIP_NAME)"`;

  const needsApiTools = mode === "tag" || mode === "latest";
  const apiTools = needsApiTools
    ? `command -v jq    >/dev/null 2>&1 || { apt-get update -y && apt-get install -y --no-install-recommends jq; }
command -v curl  >/dev/null 2>&1 || { apt-get update -y && apt-get install -y --no-install-recommends curl; }
command -v unzip >/dev/null 2>&1 || { apt-get update -y && apt-get install -y --no-install-recommends unzip; }`
    : `command -v curl  >/dev/null 2>&1 || { apt-get update -y && apt-get install -y --no-install-recommends curl; }
command -v unzip >/dev/null 2>&1 || { apt-get update -y && apt-get install -y --no-install-recommends unzip; }`;

  return `#!/usr/bin/env bash
# ${spec.short} Node-Spinner-Upper — update.sh
# Swaps the ${spec.daemonBin} binaries in /usr/local/bin in place.
# Leaves DATA_DIR, wallet.dat, and ${spec.confName} untouched.
${header}
set -euo pipefail

log() { printf "\\033[1;36m[${tagL}-update]\\033[0m %s\\n" "$*"; }

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root (sudo bash update.sh)" >&2
  exit 1
fi

# shellcheck disable=SC1091
. /etc/os-release
case "\${VERSION_ID:-}" in
  22.04|24.04) ;;
  *) echo "Unsupported Ubuntu version: \$VERSION_ID. Use 22.04 or 24.04." >&2; exit 1;;
esac
UBUNTU_TAG="ubuntu\${VERSION_ID%%.*}"

${apiTools}

${resolveBlock}

CURRENT=\$(${spec.daemonBin} --version 2>/dev/null | head -n1 || echo "not installed")
log "Current: \$CURRENT"
log "Downloading \$ZIP_NAME"
TMP=\$(mktemp -d); trap 'rm -rf "\$TMP"' EXIT
curl -fsSL "\$RELEASE_URL" -o "\$TMP/\$ZIP_NAME"
${releaseVerificationSh()}
unzip -q "\$TMP/\$ZIP_NAME" -d "\$TMP/unpacked"

# Verify the NEW binaries' shared libraries BEFORE touching the running
# daemon — learned the hard way on node3/Hetzner (libminiupnpc17 missing).
log "Checking new binaries' shared libraries (daemon still running)"
if ldd "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.daemonBin}" | grep -q "not found"; then
  log "Installing missing runtime libraries"
  apt-get update -y >/dev/null 2>&1 || true
  apt-get install -y --no-install-recommends libminiupnpc17 >/dev/null 2>&1 || true
  ldconfig
fi
if ldd "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.daemonBin}" | grep -q "not found"; then
  ldd "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.daemonBin}" || true
  echo "Missing shared libraries; aborting BEFORE stopping the running daemon." >&2
  exit 1
fi

SERVICE_WAS_ACTIVE=0
if systemctl is-active --quiet ${spec.service}; then
  SERVICE_WAS_ACTIVE=1
  log "Stopping ${spec.service}"
  systemctl stop ${spec.service}
fi

log "Installing new binaries to /usr/local/bin"
install -m 0755 "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.daemonBin}"       /usr/local/bin/
install -m 0755 "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.cliBin}"    /usr/local/bin/
install -m 0755 "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.txBin}"     /usr/local/bin/
install -m 0755 "\$TMP/unpacked/archive/artifacts/usr/local/bin/${spec.walletBin}" /usr/local/bin/

if [[ "\$SERVICE_WAS_ACTIVE" == "1" ]]; then
  log "Starting ${spec.service}"
  systemctl start ${spec.service}
  sleep 2
  systemctl --no-pager --full status ${spec.service} || true
fi

log "Done. New version:"
${spec.daemonBin} --version | head -n1
`;
}
