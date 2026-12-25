import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { authorizedPollSlot, validPollSecret, validPollSignature } from "./monitor-poll-auth.server";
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
const secret = "fixture-secret-not-live-0123456789abcdef";
const bearer = (v: string) => new Request("https://example.com", { headers: { authorization: `Bearer ${v}` } });
describe("scheduled poll authorization by fixed secret", () => {
  it("accepts the configured secret", () => expect(validPollSecret(bearer(secret), secret)).toBe(true));
  it("rejects a wrong secret", () => expect(validPollSecret(bearer(secret + "x"), secret)).toBe(false));
  it("rejects when no secret is configured", () => expect(validPollSecret(bearer(""), "")).toBe(false));
  it("rejects a short configured secret", () => expect(validPollSecret(bearer("short"), "short")).toBe(false));
  it("gives a secret-bearing call the current slot", () => expect(authorizedPollSlot(bearer(secret), { signingKey: "", secret }, now)).toBe(Number(slot)));
  it("still honours a signed slot", () => expect(authorizedPollSlot(new Request("https://example.com", { headers: { "x-monitor-slot": slot, "x-monitor-signature": signature } }), { signingKey: key, secret: "" }, now)).toBe(Number(slot)));
  it("refuses a call with neither", () => expect(authorizedPollSlot(new Request("https://example.com"), { signingKey: key, secret }, now)).toBeNull());
});
