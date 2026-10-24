import { describe, expect, it } from "vitest";
import { decideAlert } from "./monitor-alerts.server";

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
