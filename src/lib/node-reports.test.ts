import { describe, expect, it } from "vitest";
import { KNOWN_NODES, isAdvancedNodeTarget } from "./node-reports";

describe("excluded TXC node-omni", () => {
  it("is not in the active owned fleet", () => {
    expect(KNOWN_NODES["node-omni.texitcoin.org"]).toBeUndefined();
    expect(Object.values(KNOWN_NODES).some((node) => node.ip === "52.55.22.141")).toBe(false);
  });

  it("does not become an Other Node", () => {
    for (const id of ["node-omni.texitcoin.org", "node-omni", "52.55.22.141", "ip-172-31-20-42"]) {
      expect(isAdvancedNodeTarget({ name: id, url: "" })).toBe(true);
    }
  });
});

describe("TXC node3 (Hetzner) back in the fleet", () => {
  it("is in the active owned fleet", () => {
    expect(KNOWN_NODES["node3.texitcoin.org"]?.ip).toBe("62.238.37.66");
  });

  it("does not become an Other Node", () => {
    for (const id of ["node3.texitcoin.org", "node3", "62.238.37.66", "2a01:4f9:c015:abad::1"]) {
      expect(isAdvancedNodeTarget({ name: id, url: "" })).toBe(true);
    }
    expect(isAdvancedNodeTarget({ name: "unrelated peer", url: "https://example.org" })).toBe(false);
  });
});