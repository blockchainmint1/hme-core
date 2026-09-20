import type { NodeConfig } from "./types";
import { getChainSpec } from "./chains";

export const INSTALLER_HOST = "https://spinner.texitcoin.org/api/public/spinner/install";

export function generateOneliner(c: NodeConfig): string {
  const spec = getChainSpec(c.chain);
  const configJson = JSON.stringify(c, null, 2);
  if (spec.kind === "geth") {
    return `curl -fsSL -X POST '${INSTALLER_HOST}' \\
  -H 'content-type: application/json' \\
  --data-binary @- <<'${spec.short}_SPINNER_CONFIG' | sudo tee /root/bootstrap-zcu-node.sh >/dev/null
${configJson}
${spec.short}_SPINNER_CONFIG
sudo chmod 0700 /root/bootstrap-zcu-node.sh
echo "Saved /root/bootstrap-zcu-node.sh — run Stage 1 from the Checklist tab"`;
  }
  return `set -euo pipefail
curl -fsSL -X POST '${INSTALLER_HOST}' \\
  -H 'content-type: application/json' \\
  --data-binary @- <<'${spec.short}_SPINNER_CONFIG' | sudo bash
${configJson}
${spec.short}_SPINNER_CONFIG`;
}
