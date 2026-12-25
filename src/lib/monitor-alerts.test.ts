import { describe, expect, it } from "vitest";
import { decideAlert, telegramSendUrl } from "./monitor-alerts.server";

describe("decideAlert (newest first)", () => {
  it("alerts down after 2 failures in a row", () => {
    expect(decideAlert([false, false, true])).toBe("down");
  });
  it("does not alert on a single failure", () => {
    expect(decideAlert([false, true, true])).toBe(null);
  });
  it("does not repeat while still down", () => {
    expect(decideAlert([false, false, false])).toBe(null);
  });
  it("alerts recovery once", () => {
    expect(decideAlert([true, false, false])).toBe("recovered");
  });
});

describe("telegramSendUrl", () => {
  it("addresses Telegram directly for a bot token", () => {
    const token = "123456789:" + "A".repeat(35);
    expect(telegramSendUrl(token)).toBe(`https://api.telegram.org/bot${token}/sendMessage`);
  });
  it("refuses anything that is not a bot token", () => {
    expect(telegramSendUrl("")).toBeNull();
    expect(telegramSendUrl("a-gateway-connection-key")).toBeNull();
  });
});
