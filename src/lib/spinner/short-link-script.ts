import type { NodeConfig } from "./types";
import { generateInstallSh } from "./generate-install-sh";
import { getChainSpec } from "./chains";

export function shortLinkScript(config: NodeConfig): string {
  return generateInstallSh({ ...config, rpcPassword: "LOCAL_RPC_PASSWORD" })
    .replace("set -Eeuo pipefail", "set -Eeuo pipefail\nLOCAL_RPC_PASSWORD=$(openssl rand -hex 32)\nexport LOCAL_RPC_PASSWORD")
    .replace("\nCHAIN_CONF\n", `\nCHAIN_CONF\nsed -i "s/^rpcpassword=LOCAL_RPC_PASSWORD$/rpcpassword=$LOCAL_RPC_PASSWORD/" "$DATA_DIR/${getChainSpec(config.chain).confName}"\n`)
    .replace("--plaintext 'LOCAL_RPC_PASSWORD'", '--plaintext "$LOCAL_RPC_PASSWORD"');
}