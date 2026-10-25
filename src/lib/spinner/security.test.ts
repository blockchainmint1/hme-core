import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defaultConfigForChain } from "./types";
import { safeZcuApis, releaseVerificationSh, TXC_RELEASE_HASHES } from "./security";
import { generateInstallSh } from "./generate-install-sh";
import { generateUpdateSh } from "./generate-update-sh";
import { shortLinkScript } from "./short-link-script";

describe("installer security rules", () => {
  it("keeps management APIs off both ZCU network listeners", () => {
    expect(safeZcuApis("eth,admin,debug,personal,net,scrypt")).toBe("eth,net,scrypt");
    const script = generateInstallSh({ ...defaultConfigForChain("zcu"), zcuHttpApi: "eth,admin", zcuWsApi: "net,debug,personal" });
    expect(script).toContain("--http.api eth ");
    expect(script).toContain("--ws.api net ");
    expect(script).not.toMatch(/--(?:http|ws)\.api .*\b(admin|debug|personal)\b/);
  });
  it("never persists a selected password in a short-link script", () => {
    const script = shortLinkScript({ ...defaultConfigForChain("txc"), rpcPassword: "not-a-real-password", enableCaddy: true, caddyDomain: "rpc.example.com" });
    expect(script).not.toContain("not-a-real-password");
    expect(script).toContain('sed -i "s/^rpcpassword=LOCAL_RPC_PASSWORD$/rpcpassword=$LOCAL_RPC_PASSWORD/"');
    expect(script).toContain("<<'CHAIN_CONF'");
    expect(script).toContain('--plaintext "$LOCAL_RPC_PASSWORD"');
  });
  it("rejects a mismatched download before installing", () => {
    const dir = mkdtempSync(join(tmpdir(), "txc-checksum-"));
    try {
      writeFileSync(join(dir, "archive.zip"), "tampered");
      expect(() => execFileSync("bash", ["-c", `set -e; TMP='${dir}'; ZIP_NAME=archive.zip; RELEASE_URL=https://example.com/archive.zip; RELEASE_SHA256=${"0".repeat(64)}; ${releaseVerificationSh()}`], { stdio: "pipe" })).toThrow();
    } finally { rmSync(dir, { recursive: true }); }
  });
  it("requires a checksum for unknown archives", () => {
    expect(() => execFileSync("bash", ["-c", `set -e; RELEASE_URL=https://example.com/archive.zip; ${releaseVerificationSh()}`], { stdio: "pipe", env: { PATH: process.env['PATH'] } })).toThrow();
  });
  it("pins both current official release fingerprints", () => {
    expect(TXC_RELEASE_HASHES["txc-amd-ubuntu22-v0.26.1.zip"]).toBe("c85c07f05036dc0f3d775fa8271f9cddbda0a4105a660a977116d15d3f533607");
    expect(TXC_RELEASE_HASHES["txc-amd-ubuntu24-v0.26.1.zip"]).toBe("109078644df81f9e6fe8a19ad7afa78903f1ff86b3a34b754812a5fcfe56ecfb");
  });
  it("checks archive integrity before unpacking on install and update", () => {
    for (const script of [generateInstallSh(defaultConfigForChain("txc")), generateUpdateSh(defaultConfigForChain("txc"))]) {
      expect(script.indexOf("sha256sum --check")).toBeLessThan(script.indexOf("unzip -q"));
      expect(script).not.toContain("http://archive.ubuntu.com");
      execFileSync("bash", ["-n"], { input: script });
    }
  });
});