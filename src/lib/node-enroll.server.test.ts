import { afterEach, describe, expect, it } from "vitest";
import {
  enrollmentTarget,
  recordAttempt,
  tokenFingerprint,
  tokenMatches,
  tooManyAttempts,
} from "./node-enroll.server";

const FIXTURE_TOKEN = "hme-fixture-report-token-0123456789abcdef";
const SECRET_ENV = "ISK_NEW_NODE1_REPORT_TOKEN";

afterEach(() => {
  delete process.env[SECRET_ENV];
  delete process.env["ISK_DO_REPORT_TOKEN"];
  delete process.env["ISK_NEW_NODE2_REPORT_TOKEN"];
  delete process.env["ISK_MEMPOOL_REPORT_TOKEN"];
});

describe("node report enrollment", () => {
  it("binds the TXC pool only to its dedicated reporting credential", () => {
    const otherToken = "other-fixture-report-token-0123456789abcdef";
    const env = { TXC_MEMPOOL_REPORT_TOKEN: otherToken };
    expect(enrollmentTarget("ip-172-31-83-232", env)).toBeNull();
    const target = enrollmentTarget("ip-172-31-83-232", { ...env, TXC_POOL_REPORT_TOKEN: FIXTURE_TOKEN });
    expect(target?.asset).toBe("TXC");
    if (!target) throw new Error("Missing pool target");
    expect(tokenMatches(FIXTURE_TOKEN, target.expected)).toBe(true);
    expect(tokenMatches(otherToken, target.expected)).toBe(false);
    expect(enrollmentTarget("ip-172-31-83-233", { TXC_POOL_REPORT_TOKEN: FIXTURE_TOKEN })).toBeNull();
  });
  it("binds TXC mempool to its dedicated credential and no other node", () => {
    const otherToken = "other-fixture-report-token-0123456789abcdef";
    const env = { TXC_NODE1_REPORT_TOKEN: otherToken };
    expect(enrollmentTarget("ip-172-31-31-107", env)).toBeNull();
    const configured = { ...env, TXC_MEMPOOL_REPORT_TOKEN: FIXTURE_TOKEN };
    const target = enrollmentTarget("ip-172-31-31-107", configured);
    expect(target?.asset).toBe("TXC");
    if (!target) throw new Error("Missing TXC mempool enrollment target");
    expect(tokenMatches(FIXTURE_TOKEN, target.expected)).toBe(true);
    expect(tokenMatches(otherToken, target.expected)).toBe(false);
    expect(enrollmentTarget("ip-172-31-31-108", configured)).toBeNull();
  });

  it("binds TXC node1 to its own secret, not node2's", () => {
    delete process.env["TXC_NODE1_REPORT_TOKEN"];
    process.env["TXC_NODE2_REPORT_TOKEN"] = FIXTURE_TOKEN;
    try {
      expect(enrollmentTarget("ip-172-31-36-2")).toBeNull();
      process.env["TXC_NODE1_REPORT_TOKEN"] = FIXTURE_TOKEN;
      expect(enrollmentTarget("ip-172-31-36-2")?.asset).toBe("TXC");
    } finally {
      delete process.env["TXC_NODE1_REPORT_TOKEN"];
      delete process.env["TXC_NODE2_REPORT_TOKEN"];
    }
  });

  it("binds TXC node2 to the TXC asset and only its own secret", () => {
    process.env["TXC_NODE2_REPORT_TOKEN"] = FIXTURE_TOKEN;
    try {
      expect(enrollmentTarget("ip-172-31-29-202")?.asset).toBe("TXC");
      expect(enrollmentTarget("isk-node1-new")).toBeNull();
    } finally {
      delete process.env["TXC_NODE2_REPORT_TOKEN"];
    }
  });

  it("binds isk-node1-new to the ISK asset and its dedicated secret", () => {
    process.env[SECRET_ENV] = FIXTURE_TOKEN;
    const target = enrollmentTarget("isk-node1-new");
    expect(target?.asset).toBe("ISK");
  });

  it("accepts only the exact token held in the server-only secret", () => {
    process.env[SECRET_ENV] = FIXTURE_TOKEN;
    const target = enrollmentTarget("isk-node1-new");
    expect(target).not.toBeNull();
    if (!target) throw new Error("Missing enrollment target");
    expect(tokenMatches(FIXTURE_TOKEN, target.expected)).toBe(true);
    expect(tokenMatches(FIXTURE_TOKEN + "x", target.expected)).toBe(false);
    expect(tokenMatches("a".repeat(40), target.expected)).toBe(false);
    expect(tokenFingerprint(FIXTURE_TOKEN)).toHaveLength(64);
  });

  it("binds the DO node to its own ISK key, never node1's key", () => {
    process.env[SECRET_ENV] = FIXTURE_TOKEN;
    expect(enrollmentTarget("node-isk")).toBeNull();
    process.env["ISK_DO_REPORT_TOKEN"] = "do-fixture-report-token-0123456789abcdef";
    const target = enrollmentTarget("node-isk");
    expect(target?.asset).toBe("ISK");
    if (!target) throw new Error("Missing DO enrollment target");
    expect(tokenMatches("do-fixture-report-token-0123456789abcdef", target.expected)).toBe(true);
    expect(tokenMatches(FIXTURE_TOKEN, target.expected)).toBe(false);
  });

  it("binds node2 to its own ISK key, never node1 or DO keys", () => {
    process.env[SECRET_ENV] = FIXTURE_TOKEN;
    process.env["ISK_DO_REPORT_TOKEN"] = "do-fixture-report-token-0123456789abcdef";
    expect(enrollmentTarget("isk-node2-new")).toBeNull();
    const node2Token = "node2-fixture-report-token-0123456789abcdef";
    process.env["ISK_NEW_NODE2_REPORT_TOKEN"] = node2Token;
    const target = enrollmentTarget("isk-node2-new");
    expect(target?.asset).toBe("ISK");
    if (!target) throw new Error("Missing node2 enrollment target");
    expect(tokenMatches(node2Token, target.expected)).toBe(true);
    expect(tokenMatches(FIXTURE_TOKEN, target.expected)).toBe(false);
    expect(tokenMatches(process.env["ISK_DO_REPORT_TOKEN"], target.expected)).toBe(false);
  });

  it("binds the mempool node to its own ISK key, never another node's key", () => {
    const otherToken = "other-fixture-report-token-0123456789abcdef";
    const mempoolToken = "mempool-fixture-report-token-0123456789abcdef";
    const env = { ISK_NEW_NODE1_REPORT_TOKEN: otherToken, ISK_DO_REPORT_TOKEN: otherToken,
      ISK_NEW_NODE2_REPORT_TOKEN: otherToken };
    expect(enrollmentTarget("isk-mempool-api", env)).toBeNull();
    const target = enrollmentTarget("isk-mempool-api", { ...env, ISK_MEMPOOL_REPORT_TOKEN: mempoolToken });
    expect(target?.asset).toBe("ISK");
    if (!target) throw new Error("Missing mempool enrollment target");
    expect(tokenMatches(mempoolToken, target.expected)).toBe(true);
    expect(tokenMatches(otherToken, target.expected)).toBe(false);
  });

  it("refuses unknown node keys and unconfigured secrets", () => {
    expect(enrollmentTarget("some-random-node")).toBeNull();
    expect(enrollmentTarget("isk-node1-new")).toBeNull();
  });

  it("rejects an unconfigured secret even for a known node key", () => {
    process.env[SECRET_ENV] = "short";
    expect(enrollmentTarget("isk-node1-new")).toBeNull();
  });

  it("throttles repeated enrollment attempts per caller", () => {
    const ip = "203.0.113.7";
    const start = 1_000_000;
    for (let i = 0; i < 20; i += 1) recordAttempt(ip, start);
    expect(tooManyAttempts(ip, start)).toBe(true);
    expect(tooManyAttempts("198.51.100.9", start)).toBe(false);
    expect(tooManyAttempts(ip, start + 10 * 60 * 1000)).toBe(false);
  });
});
