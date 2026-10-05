import { createFileRoute } from "@tanstack/react-router";
import { randomBytes } from "node:crypto";

// One-time file relay for boxes that can only be reached from a browser terminal.
// A build box pushes an artifact here with a shared token, it lands in a private
// bucket, and the target box pulls it back with the same token - the endpoint
// hands out a short-lived signed link, so nothing is ever public and nothing
// stays behind after cleanup.

const BUCKET = "build-relay";
const MAX_BYTES = 300 * 1024 * 1024;
const LINK_TTL_SECONDS = 3 * 60 * 60;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-relay-token",
  "Access-Control-Max-Age": "86400",
} as const;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });

const text = (body: string, status = 200) =>
  new Response(`${body}\n`, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...CORS },
  });

const authorized = (request: Request) => {
  const expected = process.env["RELAY_TOKEN"];
  const given = request.headers.get("x-relay-token") ?? "";
  return Boolean(expected) && given === expected;
};

const safeName = (raw: string | null) => {
  const cleaned = (raw ?? "artifact.bin")
    .split("/")
    .pop()!
    .replace(/[^A-Za-z0-9._-]/g, "")
    .slice(0, 80);
  return cleaned.length > 0 ? cleaned : "artifact.bin";
};

const receive = async (request: Request) => {
  if (!authorized(request)) return json({ error: "unauthorized" }, 401);

  const url = new URL(request.url);
  const name = safeName(url.searchParams.get("name"));
  const buffer = await request.arrayBuffer();

  if (buffer.byteLength === 0) return json({ error: "empty upload" }, 400);
  if (buffer.byteLength > MAX_BYTES) {
    return json({ error: `too large (${buffer.byteLength} bytes, max ${MAX_BYTES})` }, 413);
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const path = `${Date.now()}-${randomBytes(8).toString("hex")}-${name}`;

  const upload = await supabaseAdmin.storage.from(BUCKET).upload(path, buffer, {
    contentType: "application/octet-stream",
    upsert: false,
  });
  if (upload.error) return json({ error: upload.error.message }, 500);

  const signed = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(path, LINK_TTL_SECONDS);
  if (signed.error || !signed.data) {
    await supabaseAdmin.storage.from(BUCKET).remove([path]);
    return json({ error: signed.error?.message ?? "could not sign link" }, 500);
  }

  return json({
    bytes: buffer.byteLength,
    path,
    download_url: signed.data.signedUrl,
    expires_in: LINK_TTL_SECONDS,
  });
};

// Hand out a fresh link for the newest stored artifact (optionally narrowed by name).
const issue = async ({ request }: { request: Request }) => {
  if (!authorized(request)) return text("unauthorized", 401);

  const wanted = new URL(request.url).searchParams.get("name");
  const wantJson = new URL(request.url).searchParams.get("format") === "json";

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Large files: hand out a direct upload link so the bytes skip this server.
  if (new URL(request.url).searchParams.get("mode") === "upload") {
    const path = `${Date.now()}-${randomBytes(8).toString("hex")}-${safeName(wanted)}`;
    const up = await supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (up.error || !up.data) return text(up.error?.message ?? "could not sign upload", 500);
    return text(up.data.signedUrl);
  }
  const listed = await supabaseAdmin.storage.from(BUCKET).list("", { limit: 1000 });
  if (listed.error) return json({ error: listed.error.message }, 500);

  let files = (listed.data ?? []).filter((entry) =>
    typeof entry.name === "string" && !entry.name.endsWith("/"),
  );
  if (wanted) files = files.filter((entry) => entry.name.endsWith(`-${safeName(wanted)}`));
  files.sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
  const newest = files[0];
  if (!newest) return text("no artifacts stored", 404);

  const signed = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(newest.name, LINK_TTL_SECONDS);
  if (signed.error || !signed.data) {
    return json({ error: signed.error?.message ?? "could not sign link" }, 500);
  }

  if (wantJson) {
    return json({
      path: newest.name,
      download_url: signed.data.signedUrl,
      expires_in: LINK_TTL_SECONDS,
    });
  }
  return text(signed.data.signedUrl);
};

export const Route = createFileRoute("/api/public/relay")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: issue,
      POST: async ({ request }) => receive(request),
      PUT: async ({ request }) => receive(request),
      DELETE: async ({ request }) => {
        if (!authorized(request)) return json({ error: "unauthorized" }, 401);
        const path = new URL(request.url).searchParams.get("path");
        if (!path) return json({ error: "path required" }, 400);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const removed = await supabaseAdmin.storage.from(BUCKET).remove([path]);
        if (removed.error) return json({ error: removed.error.message }, 500);
        return json({ removed: path });
      },
    },
  },
});
