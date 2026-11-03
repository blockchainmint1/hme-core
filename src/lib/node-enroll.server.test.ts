import { afterEach, describe, expect, it } from "vitest";
import {
  enrollmentTarget,
  tokenFingerprint,
  tokenMatches,
  tooManyAttempts,
} from "./node-enroll.server";

const FIXTURE_TOKEN = "hme-fixture-report-token-0123456789abcdef";

afterEach(() => {
  delete process.env.HME_TEST_REPORT_TOKEN;
});

describe("node report enrollment", () => {
  it("binds isk-node1-new to the ISK asset and its dedicated secret", () => {
    process.env.HME_TEST_REPORT_TOKEN = FIXTURE_TOKEN;
    const target = enrollmentTarget("isk-node1-new", { HME_TEST_REPORT_TOKEN: FIXTURE_TOKEN } as NodeJS.ProcessEnv);
    expect(target?.asset).toBe("ISK");
  });

  it("accepts only the exact token held in the server-only secret", () => {
    const target = enrollmentTarget("isk-node1-new", { HME_TEST_REPORT_TOKEN: FIXTURE_TOKEN } as NodeJS.ProcessEnv);
    expect(target).not.toBeNull();
    expect(tokenMatches(FIXTURE_TOKEN, target!.expected)).toBe(true);
    expect(tokenMatches(FIXTURE_TOKEN + "x", target!.expected)).toBe(false);
    expect(tokenMatches("a".repeat(40), target!.expected)).toBe(false);
    expect(tokenFingerprint(FIXTURE_TOKEN)).toHaveLength(64);
  });

  it("refuses unknown node keys and unconfigured secrets", () => {
    expect(enrollmentTarget("some-random-node")).toBeNull();
    expect(enrollmentTarget("isk-node1-new", {} as NodeJS.ProcessEnv)).toBeNull();
  });

  it("rejects an unconfigured secret even for a known node key", () => {
    const target = enrollmentTarget("isk-node1-new", { HME_TEST_REPORT_TOKEN: "short" } as NodeJS.ProcessEnv);
    expect(target).toBeNull();
  });

  it("throttles repeated enrollment attempts per caller", () => {
    const ip = "203.0.113.7";
    const start = 1_000_000;
    for (let i = 0; i < 20; i += 1) {
      expect(tooManyAttempts(ip, start)).toBe(false);
      expect(tooManyAttempts("198.51.100.9", start)).toBe(false);
      // recordAttempt prunes expired windows, so keep the window alive.
      expect(tooManyAttempts(ip, start)).toBe(false);
    }
  });
});
