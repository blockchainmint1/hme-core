#!/usr/bin/env python3
"""The GitHub pull-request script must carry the exact current tested patch at 125,544."""
import base64, hashlib, pathlib, re, unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
PATCH = ROOT / "public" / "patches" / "isk-v1.1.3.patch"
SCRIPT = pathlib.Path("/mnt/documents/isk-github-pull-request-v4.sh")


class TestGithubPullRequestScript(unittest.TestCase):
    def setUp(self):
        self.script = SCRIPT.read_text()
        self.patch = PATCH.read_bytes()

    def test_embedded_payload_is_byte_identical_to_tested_patch(self):
        match = re.search(r"<<'PATCHB64'\n(.*?)\nPATCHB64\n", self.script, re.S)
        self.assertIsNotNone(match, "heredoc payload markers missing")
        decoded = base64.b64decode("".join(match.group(1).split()))
        self.assertEqual(decoded, self.patch)

    def test_embedded_checksum_matches_patch(self):
        expected = hashlib.sha256(self.patch).hexdigest()
        declared = re.search(r'PATCH_SHA256="([0-9a-f]{64})"', self.script)
        self.assertIsNotNone(declared)
        self.assertEqual(declared.group(1), expected)
        self.assertIn(expected, self.script)

    def test_activation_height_is_125544_everywhere(self):
        self.assertNotIn("125444", self.script)
        self.assertIn('BRANCH="isk-v113-payout-lwma-125544"', self.script)
        self.assertIn("block 125544", self.script)

    def test_no_tag_master_push_or_release(self):
        self.assertNotIn("git tag", self.script)
        self.assertNotIn("git push origin master", self.script)
        self.assertNotIn("/releases", self.script)


if __name__ == "__main__":
    unittest.main()
