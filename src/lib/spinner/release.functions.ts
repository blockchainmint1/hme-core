import { createServerFn } from "@tanstack/react-start";
import { CHAIN_SPECS, type ChainId } from "./chains";

// In-memory cache per chain; lives for the lifetime of the worker instance.
// GitHub's unauthenticated API allows 60 req/hr per IP — once a day is plenty.
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const cache = new Map<ChainId, { tag: string; fetchedAt: number }>();

const isChainId = (v: unknown): v is ChainId =>
  typeof v === "string" && v in CHAIN_SPECS;

export const getLatestReleaseTag = createServerFn({ method: "GET" })
  .inputValidator((data: unknown): { chain: ChainId } => {
    const chain = (data as { chain?: unknown } | undefined)?.chain;
    if (!isChainId(chain)) throw new Error("invalid chain");
    return { chain };
  })
  .handler(
    async ({
      data,
    }): Promise<{ tag: string; fetchedAt: number; fallback: boolean }> => {
      const { chain } = data;
      const spec = CHAIN_SPECS[chain];
      const now = Date.now();
      const hit = cache.get(chain);
      if (hit && now - hit.fetchedAt < ONE_DAY_MS) {
        return { tag: hit.tag, fetchedAt: hit.fetchedAt, fallback: false };
      }
      try {
        const res = await fetch(
          `https://api.github.com/repos/${spec.releaseRepo}/releases/latest`,
          {
            headers: {
              accept: "application/vnd.github+json",
              "user-agent": `${spec.shortLower}-node-spinner`,
            },
          },
        );
        if (!res.ok) throw new Error(`GitHub API ${res.status}`);
        const json = (await res.json()) as { tag_name?: string };
        const tag = json.tag_name ?? spec.pinnedVersion;
        cache.set(chain, { tag, fetchedAt: now });
        return { tag, fetchedAt: now, fallback: false };
      } catch {
        return { tag: spec.pinnedVersion, fetchedAt: now, fallback: true };
      }
    },
  );