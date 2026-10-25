import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "node:crypto";
import { bearerToken } from "@/lib/request-auth.server";

// One-time scheduler provisioning. The private relay credential authenticates
// this operation; no secret is returned, placed in SQL source, or sent to a user.
export const Route = createFileRoute("/api/public/hooks/monitor-config")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env['RELAY_TOKEN'];
        const supplied = bearerToken(request);
        if (!expected || !supplied || Buffer.byteLength(expected) !== Buffer.byteLength(supplied) ||
          !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        const key = process.env['MONITOR_POLL_SIGNING_KEY'];
        if (!key) return Response.json({ error: "Scheduler signing key not configured" }, { status: 503 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("monitor_scheduler_secret").upsert({ id: true, signing_key: key });
        if (error) return Response.json({ error: "Could not configure scheduler" }, { status: 500 });
        return Response.json({ ok: true });
      },
    },
  },
});