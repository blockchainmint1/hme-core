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
import { CHAIN_SPECS, releaseUrl } from "./chains";
import { generateChecklist } from "./generate-checklist";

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
    expect(TXC_RELEASE_HASHES["txc-amd-ubuntu22-v0.26.2.zip"]).toBe("5d46121e2b5464ab04cca52d9598e07bf2ed21da0aee192bf871b6f6efed7fc9");
    expect(TXC_RELEASE_HASHES["txc-amd-ubuntu24-v0.26.2.zip"]).toBe("2877455c2f56c6298a4008d2c54a1273237ff9f757f764816ebf316311737b30");
  });
  it("defaults TXC install and update to the corrected release", () => {
    expect(CHAIN_SPECS.txc.pinnedVersion).toBe("v0.26.2");
    expect(releaseUrl(CHAIN_SPECS.txc, CHAIN_SPECS.txc.pinnedVersion)).toBe("https://github.com/blockchainmint1/texitcoin/releases/download/v0.26.2/txc-amd-ubuntu22-v0.26.2.zip");
    for (const script of [generateInstallSh(defaultConfigForChain("txc")), generateUpdateSh(defaultConfigForChain("txc"))]) {
      const zipAssignment = script.match(/^\s*ZIP_NAME="txc-amd-\$UBUNTU_TAG-v0\.26\.2\.zip"$/m)?.[0];
      const urlAssignment = script.match(/^\s*RELEASE_URL="https:\/\/github\.com\/(?:\$RELEASE_REPO|blockchainmint1\/texitcoin)\/releases\/download\/v0\.26\.2\/\$ZIP_NAME"$/m)?.[0];
      if (!zipAssignment || !urlAssignment) throw new Error("Missing corrected release resolution");
      for (const ubuntu of ["22", "24"]) {
        const resolved = execFileSync("bash", ["-c", `set -e; UBUNTU_TAG=ubuntu${ubuntu}; RELEASE_REPO=blockchainmint1/texitcoin; ${zipAssignment}\n${urlAssignment}\nprintf '%s' "$RELEASE_URL"`], { encoding: "utf8" });
        expect(resolved).toBe(`https://github.com/blockchainmint1/texitcoin/releases/download/v0.26.2/txc-amd-ubuntu${ubuntu}-v0.26.2.zip`);
      }
    }
  });
  it("uses the Hetzner node3 seed, not the retired AWS address", () => {
    expect(CHAIN_SPECS.txc.officialPeerIps).toContain("62.238.37.66:15740");
    expect(CHAIN_SPECS.txc.officialPeerIps).not.toContain("54.243.8.200:15740");
  });
  it("binds both current URL cases to trusted hashes rather than a supplied override", () => {
    for (const ubuntu of ["22", "24"]) {
      const name = `txc-amd-ubuntu${ubuntu}-v0.26.2.zip`;
      const output = execFileSync("bash", ["-c", `set -e; RELEASE_URL=https://github.com/blockchainmint1/texitcoin/releases/download/v0.26.2/${name}; RELEASE_SHA256=${"0".repeat(64)}; TMP=/tmp; ZIP_NAME=archive.zip; sha256sum() { cat; }; ${releaseVerificationSh()}`], { encoding: "utf8" });
      expect(output.trim()).toBe(`${TXC_RELEASE_HASHES[name]}  /tmp/archive.zip`);
    }
  });
  it("checks archive integrity before unpacking on install and update", () => {
    for (const script of [generateInstallSh(defaultConfigForChain("txc")), generateUpdateSh(defaultConfigForChain("txc"))]) {
      expect(script.indexOf("sha256sum --check")).toBeLessThan(script.indexOf("unzip -q"));
      expect(script).not.toContain("http://archive.ubuntu.com");
      execFileSync("bash", ["-n"], { input: script });
    }
  });
  it("installs and updates ZCU only from the audited certificate-free release", () => {
    for (const script of [generateInstallSh(defaultConfigForChain("zcu")), generateUpdateSh(defaultConfigForChain("zcu"))]) {
      expect(script).toContain("5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0");
      expect(script).toContain("releases/download/v1.10.26-zcu-review2/geth");
      expect(script).not.toMatch(/zcu\.(?:rootkey|authkey)|\.pem|BEGIN (?:PUBLIC KEY|CERTIFICATE)/);
      expect(script).not.toContain("a877cbb27062ff7f42f8336075a911d1dc18ed4b");
      execFileSync("bash", ["-n"], { input: script });
    }
  });
  it("publishes four ZCU peers and enables discovery without opening management APIs", () => {
    const script = generateInstallSh(defaultConfigForChain("zcu"));
    for (const enode of Object.values(CHAIN_SPECS.zcu.geth?.enodes ?? {})) expect(script).toContain(enode);
    const bootnodes = script.match(/--bootnodes "([^"]*)"/)?.[1]?.split(",") ?? [];
    expect(bootnodes).toHaveLength(3);
    for (const b of bootnodes) expect(b).not.toMatch(/discport|165\.232\.175\.40/);
    expect(script).not.toContain("--nodiscover");
    expect(script).not.toContain("--port 30347");
    expect(script).toContain("Existing chain database found; preserving it without geth init");
    expect(script).toContain("preflight|go|build|layout|network|service|verify|expose");
  });
  it("keeps the ZCU checklist on the same certificate-free release path", () => {
    const steps = generateChecklist(defaultConfigForChain("zcu"));
    expect(steps.map((step) => step.title)).toContain("Download and verify the reviewed release");
    expect(steps.map((step) => step.title)).toContain("Initialize genesis and four public peers");
    const text = steps.map((step) => `${step.title}\n${step.description}\n${step.command}`).join("\n");
    expect(text).not.toMatch(/node-auth|root_public_key|node_cert|peers, and certificates|compile can take/i);
    expect(text).toContain("5549e78a…92f0");
  });
});