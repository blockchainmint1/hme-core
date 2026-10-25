import type { NodeConfig } from "./types";
import { generateInstallSh } from "./generate-install-sh";

export function shortLinkScript(config: NodeConfig): string {
  return generateInstallSh({ ...config, rpcPassword: "LOCAL_RPC_PASSWORD" })
    .replace("set -Eeuo pipefail", "set -Eeuo pipefail\nLOCAL_RPC_PASSWORD=$(openssl rand -hex 32)\nexport LOCAL_RPC_PASSWORD")
    .replace("<<'CHAIN_CONF'", "<<CHAIN_CONF")
    .replace("rpcpassword=LOCAL_RPC_PASSWORD", "rpcpassword=$LOCAL_RPC_PASSWORD")
    .replace("--plaintext 'LOCAL_RPC_PASSWORD'", '--plaintext "$LOCAL_RPC_PASSWORD"');
}