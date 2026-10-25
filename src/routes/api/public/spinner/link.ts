import { createFileRoute } from "@tanstack/react-router";
import { randomBytes } from "crypto";
import { spinnerPayload } from "@/lib/spinner/config-schema";
import { generateInstallSh } from "@/lib/spinner/generate-install-sh";
import type { NodeConfig } from "@/lib/spinner/types";
import { requireSignedIn } from "@/lib/request-auth.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
} as const;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });

export const Route = createFileRoute("/api/public/spinner/link")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        if (!(await requireSignedIn(request))) return json({ error: "Sign in to create an install link" }, 401);
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json({ error: "Invalid JSON" }, 400);
        }

        const parsed = spinnerPayload.safeParse(body);
        if (!parsed.success) {
          return json(
            {
              error: "Invalid spinner config",
              issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
            },
            400,
          );
        }

        const config = { ...parsed.data, rpcPassword: "LOCAL_RPC_PASSWORD" } as NodeConfig;
        // A short link never stores the user's password. Generate it only on
        // the target box and keep it in its protected config file.
        const script = generateInstallSh(config)
          .replace("set -Eeuo pipefail", "set -Eeuo pipefail\nLOCAL_RPC_PASSWORD=$(openssl rand -hex 32)\nexport LOCAL_RPC_PASSWORD")
          .replace("<<'CHAIN_CONF'", "<<CHAIN_CONF")
          .replace("rpcpassword=LOCAL_RPC_PASSWORD", "rpcpassword=$LOCAL_RPC_PASSWORD")
          .replace("--plaintext 'LOCAL_RPC_PASSWORD'", '--plaintext "$LOCAL_RPC_PASSWORD"');
        // Lowercase letters + digits only: browser consoles (Hetzner) render
        // underscores like hyphens and need shift for capitals, which breaks pastes.
        const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
        const id = Array.from(randomBytes(14), (b) => alphabet[b % alphabet.length]).join("");

        // The generated client types refresh from the database out of band; use a
        // minimal untyped surface for this table so the route compiles either way.
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const db = supabaseAdmin as unknown as {
          from(table: string): {
            insert(values: Record<string, unknown>): Promise<{ error: { message: string } | null }>;
            delete(): { lt(column: string, value: string): Promise<unknown> };
          };
        };

        const { error } = await db.from("spinner_install_links").insert({
          id,
          chain: config.chain,
          label: config.moniker,
          script,
          expires_at: new Date(Date.now() + 86400_000).toISOString(),
        });

        if (error) {
          return json({ error: error.message }, 500);
        }

        // Opportunistic cleanup of expired links.
        await db
          .from("spinner_install_links")
          .delete()
          .lt("expires_at", new Date().toISOString());

        return json({ ok: true, id, url: `/api/public/spinner/s/${id}` });
      },
    },
  },
});
