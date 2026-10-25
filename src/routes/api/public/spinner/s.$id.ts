import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "86400",
} as const;

export const Route = createFileRoute("/api/public/spinner/s/$id")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ params }) => {
        const id = String(params.id ?? "").trim();
        if (!id || id.length > 64) {
          return new Response("Not found\n", { status: 404, headers: CORS });
        }

        // The generated client types refresh from the database out of band; use a
        // minimal untyped surface for this table so the route compiles either way.
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const db = supabaseAdmin as unknown as {
          from(table: string): {
            select(columns: string): {
              eq(column: string, value: string): {
                maybeSingle(): Promise<{
                  data: { script: string; expires_at: string | null } | null;
                  error: { message: string } | null;
                }>;
              };
            };
          };
        };

        const { data, error } = await db
          .from("spinner_install_links")
          .select("script, expires_at")
          .eq("id", id)
          .maybeSingle();

        if (error || !data) {
          return new Response("Not found\n", { status: 404, headers: CORS });
        }

        if (!data.expires_at || !Number.isFinite(Date.parse(data.expires_at)) || Date.parse(data.expires_at) <= Date.now()) {
          return new Response("This install link has expired — generate a new one on the Node setup page.\n", {
            status: 410,
            headers: CORS,
          });
        }

        return new Response(data.script as string, {
          status: 200,
          headers: {
            "Content-Type": "text/x-shellscript; charset=utf-8",
            "Cache-Control": "no-store",
            ...CORS,
          },
        });
      },
    },
  },
});
