import { createHmac, timingSafeEqual } from "node:crypto";

export function validPollSignature(request: Request, key: string, now = Date.now()): boolean {
  const slot = request.headers.get("x-monitor-slot") ?? "";
  const signature = request.headers.get("x-monitor-signature") ?? "";
  if (!key || !/^\d+$/.test(slot) || !/^[a-f0-9]{64}$/.test(signature)) return false;
  // Restrict a captured callback to its current 15-minute slot; the database
  // claim separately prevents concurrent or replayed side effects.
  if (Number(slot) !== Math.floor(now / 900_000)) return false;
  const expected = createHmac("sha256", key).update(`monitor-poll:${slot}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
/**
 * A scheduler on the same server proves itself with a fixed secret
 * ("Authorization: Bearer <secret>") instead of a signed slot. Compared as
 * digests so neither length nor content leaks through timing.
 */
export function validPollSecret(request: Request, secret: string): boolean {
  if (secret.length < 32) return false;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!given) return false;
  const digest = (v: string) => createHmac("sha256", "monitor-poll-secret").update(v).digest();
  return timingSafeEqual(digest(given), digest(secret));
}

/**
 * The 15-minute slot this call may claim, or null when the caller is not
 * authorized. A signed call names its slot; a secret-bearing call gets the
 * current one, so either way one interval is checked at most once.
 */
export function authorizedPollSlot(
  request: Request,
  keys: { signingKey: string; secret: string },
  now = Date.now(),
): number | null {
  if (validPollSignature(request, keys.signingKey, now)) return Number(request.headers.get("x-monitor-slot"));
  if (validPollSecret(request, keys.secret)) return Math.floor(now / 900_000);
  return null;
}
