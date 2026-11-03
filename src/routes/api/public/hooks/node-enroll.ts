import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  enrollmentTarget,
  missingSecretName,
  recordAttempt,
  tokenFingerprint,
  tokenMatches,
  tooManyAttempts,
} from "@/lib/node-enroll.server";

const enrollPayload = z.object({
  node_key: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,119}$/),
  asset: z.enum(["TXC", "ISK", "ZCU"]),
  token: z.string().min(32).max(256),
});

const CORS = {
  "content-type": "application/json",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, authorization",
  "access-control-allow-methods": "POST, OPTIONS",
};

function callerIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export const Route = createFileRoute("/api/public/hooks/node-enroll")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const ip = callerIp(request);
        if (tooManyAttempts(ip)) {
          return Response.json({ error: "Too many attempts; try later" }, { status: 429, headers: CORS });
        }
        recordAttempt(ip);

        let parsed: z.infer<typeof enrollPayload>;
        try {
          parsed = enrollPayload.parse(await request.json());
        } catch {
          return Response.json({ error: "Invalid enrollment request" }, { status: 400, headers: CORS });
        }

        const target = enrollmentTarget(parsed.node_key);
        if (!target) {
          if (missingSecretName(parsed.node_key)) {
            console.error(`node-enroll: secret not configured for ${parsed.node_key}`);
          }
          // Same delay and message for unknown nodes and wrong tokens so the
          // endpoint does not disclose which machines exist.
          await new Promise((resolve) => setTimeout(resolve, 400));
          return Response.json({ error: "Enrollment rejected" }, { status: 401, headers: CORS });
        }

        if (!tokenMatches(parsed.token, target.expected)) {
          await new Promise((resolve) => setTimeout(resolve, 400));
          return Response.json({ error: "Enrollment rejected" }, { status: 401, headers: CORS });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("node_report_credentials").upsert(
          {
            node_key: parsed.node_key,
            asset: target.asset,
            token_sha256: tokenFingerprint(parsed.token),
            enabled: true,
          },
          { onConflict: "node_key" },
        );
        if (error) {
          console.error("node-enroll: credential upsert failed:", error.message);
          return Response.json({ error: "Enrollment storage failed" }, { status: 500, headers: CORS });
        }

        return Response.json({ ok: true, node_key: parsed.node_key, asset: target.asset }, { headers: CORS });
      },
    },
  },
});
