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