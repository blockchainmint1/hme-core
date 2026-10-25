import { z } from "zod";
import { ZCU_SAFE_APIS, safeZcuApis } from "./security";

// Shared validation for the node-setup ("spinner") config. Used by both the
// direct installer endpoint and the short-link endpoint so they accept
// exactly the same config.
const safeText = z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9._:@/+=, -]+$/);
const safeOptionalText = z.string().trim().max(500).regex(/^[A-Za-z0-9._:@/+=,\s-]*$/);
const looseOptionalText = z.string().trim().max(500).default("");
const apiListText = z.string().trim().max(200).regex(/^[A-Za-z0-9,]+$/).default(ZCU_SAFE_APIS).transform(safeZcuApis);

export const spinnerPayload = z.object({
  chain: z.enum(["txc", "isk", "zcu"]),
  moniker: safeText,
  network: z.enum(["mainnet", "testnet"]),
  p2pPort: z.number().int().min(1).max(65535),
  rpcPort: z.number().int().min(1).max(65535),
  rpcUser: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9._-]+$/).default(""),
  rpcPassword: z.string().min(1).max(128).regex(/^[A-Za-z0-9._~!@%+=:,/-]+$/).default(""),
  txindex: z.boolean().default(false),
  pruning: z.boolean().default(false),
  pruneSizeMB: z.number().int().min(550).max(50000).default(5000),
  ufw: z.boolean(),
  systemd: z.boolean(),
  dedicatedUser: z.boolean().default(true),
  dbCacheMB: z.number().int().min(4).max(16384).default(450),
  maxConnections: z.number().int().min(1).max(1000).default(125),
  useOfficialPeers: z.boolean().default(true),
  addnodes: safeOptionalText.default(""),
  extraRpcAllowIp: safeOptionalText.default(""),
  installLatest: z.boolean().default(false),
  releaseTag: z.string().trim().max(80).regex(/^$|^v?[A-Za-z0-9._-]+$/).default(""),
  customZipUrl: z.string().trim().max(500).regex(/^$|^https:\/\/[A-Za-z0-9._~:/?#[\]@!$&()*+,;=%-]+$/).default(""),
  enableSwap: z.boolean(),
  swapSizeGB: z.number().int().min(1).max(32),
  enableCaddy: z.boolean().default(false),
  caddyDomain: z.string().trim().max(255).regex(/^$|^[A-Za-z0-9.-]+$/).default(""),
  caddyEmail: z.string().trim().max(255).regex(/^$|^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/).default(""),
  phoneHome: z.boolean().default(true),
  // ZCU (geth) specific
  zcuDataDir: looseOptionalText,
  zcuAutoExtIp: z.boolean().default(true),
  zcuHttpApi: apiListText,
  zcuWsApi: apiListText,
  zcuSyncMode: z.enum(["full", "snap", "light"]).default("full"),
});
