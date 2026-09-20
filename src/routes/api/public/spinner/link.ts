import { createFileRoute } from "@tanstack/react-router";
import { randomBytes } from "crypto";
import { spinnerPayload } from "@/lib/spinner/config-schema";
import { generateInstallSh } from "@/lib/spinner/generate-install-sh";
import type { NodeConfig } from "@/lib/spinner/types";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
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

        const config = parsed.data as NodeConfig;
        const script = generateInstallSh(config);
        const id = randomBytes(9).toString("base64url"); // ~12 chars, unguessable

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("spinner_install_links").insert({
          id,
          chain: config.chain,
          label: config.moniker,
          script,
        });

        if (error) {
          return json({ error: error.message }, 500);
        }

        // Opportunistic cleanup of expired links.
        await supabaseAdmin
          .from("spinner_install_links")
          .delete()
          .lt("expires_at", new Date().toISOString());

        return json({ ok: true, id, url: `/api/public/spinner/s/${id}` });
      },
    },
  },
});
