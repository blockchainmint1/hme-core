export const ZCU_SAFE_APIS = "eth,net,web3,txpool,scrypt";

// HTTP and WebSocket listeners can be proxied later, so never put management
// APIs on either listener. Operators can use geth's local IPC console instead.
export function safeZcuApis(value: string): string {
  const allowed = new Set(ZCU_SAFE_APIS.split(","));
  const selected = value.split(",").filter((api) => allowed.has(api));
  return [...new Set(selected)].join(",") || ZCU_SAFE_APIS;
}

export const TXC_RELEASE_HASHES: Record<string, string> = {
  "txc-amd-ubuntu22-v0.26.1.zip": "c85c07f05036dc0f3d775fa8271f9cddbda0a4105a660a977116d15d3f533607",
  "txc-amd-ubuntu24-v0.26.1.zip": "109078644df81f9e6fe8a19ad7afa78903f1ff86b3a34b754812a5fcfe56ecfb",
};

// Unknown assets require an independently obtained checksum; never silently
// install an unverified binary. Known checksums are bound to the official URL.
export function releaseVerificationSh(): string {
  return `EXPECTED_SHA256="\${RELEASE_SHA256:-}"
case "$RELEASE_URL" in
${Object.entries(TXC_RELEASE_HASHES).map(([name, hash]) => `  https://github.com/blockchainmint1/texitcoin/releases/download/v0.26.1/${name}) EXPECTED_SHA256="${hash}" ;;`).join("\n")}
esac
[[ "$EXPECTED_SHA256" =~ ^[a-fA-F0-9]{64}$ ]] || { echo "No trusted checksum for this download. Set RELEASE_SHA256 to an independently verified SHA256 before running." >&2; exit 1; }
printf '%s  %s\\n' "$EXPECTED_SHA256" "$TMP/$ZIP_NAME" | sha256sum --check --status || { echo "Release checksum mismatch; refusing to unpack or install." >&2; exit 1; }`;
}