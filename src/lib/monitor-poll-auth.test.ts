import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { validPollSignature } from "./monitor-poll-auth.server";
const now = 1800000000000;
const slot = String(Math.floor(now / 900000));
const key = "fixture-key-not-a-live-secret";
const signature = createHmac("sha256", key).update(`monitor-poll:${slot}`).digest("hex");
describe("scheduled poll authorization", () => {
  it("rejects unsigned calls", () => expect(validPollSignature(new Request("https://example.com"), key, now)).toBe(false));
  it("accepts a valid current-slot signature", () => expect(validPollSignature(new Request("https://example.com", { headers: { "x-monitor-slot": slot, "x-monitor-signature": signature } }), key, now)).toBe(true));
  it("rejects a captured callback from an earlier interval", () => expect(validPollSignature(new Request("https://example.com", { headers: { "x-monitor-slot": slot, "x-monitor-signature": signature } }), key, now + 900000)).toBe(false));
  it("rejects incorrect signatures", () => expect(validPollSignature(new Request("https://example.com", { headers: { "x-monitor-slot": slot, "x-monitor-signature": "0".repeat(64) } }), key, now)).toBe(false));
});