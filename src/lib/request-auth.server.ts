import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  return header?.startsWith("Bearer ") ? header.slice(7) : null;
}

export function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function requireSignedIn(request: Request): Promise<boolean> {
  const token = bearerToken(request);
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!token || token.split(".").length !== 3 || !url || !key) return false;
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { apikey: key, Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await client.auth.getClaims(token);
  return !error && typeof data?.claims?.sub === "string";
}