import { createFileRoute } from "@tanstack/react-router";
import { spinnerPayload } from "@/lib/spinner/config-schema";
import { generateInstallSh } from "@/lib/spinner/generate-install-sh";
import type { NodeConfig } from "@/lib/spinner/types";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
} as const;

const plain = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/x-shellscript; charset=utf-8", ...CORS },
  });

export const Route = createFileRoute("/api/public/spinner/install")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return plain("Invalid JSON\n", 400);
        }

        const parsed = spinnerPayload.safeParse(body);
        if (!parsed.success) {
          return plain(`Invalid spinner config:\n${parsed.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`).join("\n")}\n`, 400);
        }

        const config: NodeConfig = parsed.data as NodeConfig;
        return plain(generateInstallSh(config));
      },
    },
  },
});
