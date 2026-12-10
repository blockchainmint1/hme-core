import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
STATIC = ROOT / "public/zcu/static-nodes.json"
GENESIS = ROOT / "public/zcu/mainnet-genesis.json"
GUIDE = ROOT / "public/zcu/README.md"
INSTALLER = ROOT / "public/bootstrap-zcu-node.sh"

EXPECTED_NODES = {
    "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347",
    "enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347",
    "enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347",
    "enode://f13c4ee48d08956c5efad61395774cce99cf15a5323d2524b415c3e5ef857c05eb3d0b0d6b62b97644982cf1a8d2961248eea826f87bc0499d7d871900c9ee1b@165.232.175.40:31347?discport=0",
}


class ZcuPublicNodeGuideTest(unittest.TestCase):
    def test_exactly_four_reviewed_public_static_nodes(self):
        nodes = json.loads(STATIC.read_text())
        self.assertEqual(len(nodes), 4)
        self.assertEqual(set(nodes), EXPECTED_NODES)

    def test_mainnet_genesis_preserves_live_chain_and_legacy_economics(self):
        genesis = json.loads(GENESIS.read_text())
        self.assertEqual(genesis["config"]["chainId"], 90031273)
        self.assertEqual(genesis["config"]["scrypt"], {
            "requiredCoinbaseAddress": "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
            "requiredCoinbaseActivationHeight": 1,
        })
        self.assertNotIn("zcuUpgradeCoinbase", genesis["config"])
        self.assertNotIn("zcuUpgrade", genesis["config"])

    def test_installer_uses_only_the_reviewed_release_fingerprint(self):
        script = INSTALLER.read_text()
        self.assertIn("RELEASE_SHA256=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0", script)
        self.assertIn("releases/download/v1.10.26-zcu-review2/geth", script)
        self.assertIn("sha256sum -c -", script)
        self.assertNotRegex(script, r"REPO=|COMMIT=|make geth|git clone|apt-get install[^\n]*golang")

    def test_public_installer_has_no_certificate_or_mining_setup(self):
        script = INSTALLER.read_text()
        self.assertNotRegex(script, r"zcu\.(?:rootkey|authkey)|\.pem|BEGIN (?:PUBLIC KEY|CERTIFICATE)")
        self.assertNotRegex(script, r"--(?:miner|mine)|admin,scrypt|miner,admin")
        self.assertIn("Refusing to initialize an existing ZCU chain database", script)

    def test_installer_uses_correct_peer_port_and_local_safe_apis(self):
        script = INSTALLER.read_text()
        self.assertIn("--port 31347", script)
        self.assertNotIn("--port 30347", script)
        self.assertEqual(script.count("--http.api eth,net,web3,txpool,scrypt"), 1)
        self.assertEqual(script.count("--ws.api eth,net,web3,txpool,scrypt"), 1)
        self.assertNotIn("--nodiscover", script)
        self.assertIn("--bootnodes \"$BOOTNODES\"", script)
        bootnodes = re.search(r"^BOOTNODES='([^']*)'", script, re.M).group(1).split(",")
        self.assertEqual(len(bootnodes), 3)
        self.assertTrue(all("discport" not in b and "165.232.175.40" not in b for b in bootnodes))
        self.assertIn("for _ in $(seq 1 30); do", script)
        self.assertIn("systemctl is-active --quiet zcu-geth && break", script)
        self.assertNotIn("ufw allow OpenSSH", script)
        self.assertNotIn("ufw --force enable", script)
        # Cloud hosts carry a private interface address, so rules bound to the public IP never match.
        self.assertIn("ufw allow 31347/tcp", script)
        self.assertIn("ufw allow 31347/udp", script)
        self.assertNotIn('to "$EXTIP"', script)

    def test_guide_and_installer_publish_the_same_four_nodes(self):
        guide = GUIDE.read_text()
        script = INSTALLER.read_text()
        embedded = re.search(r"cat > \"\$ZCU_ROOT/config/static-nodes.json\" <<'JSON'\n(.*?)\nJSON", script, re.S)
        self.assertIsNotNone(embedded)
        self.assertEqual(json.loads(embedded.group(1)), json.loads(STATIC.read_text()))
        for node in EXPECTED_NODES:
            self.assertIn(node, guide)
            self.assertIn(node, script)


if __name__ == "__main__":
    unittest.main()


class ZcuGenesisMatchTest(unittest.TestCase):
    def test_hosted_genesis_matches_installer_embedded_genesis(self):
        for path in (INSTALLER, ROOT / "public/zcu/outside-sync-test.sh"):
            m = re.search(r"cat > \"\$ZCU_ROOT/config/genesis.json\" <<'JSON'\n(.*?)\nJSON", path.read_text(), re.S)
            self.assertIsNotNone(m, path)
            self.assertEqual(json.loads(m.group(1)), json.loads(GENESIS.read_text()))
