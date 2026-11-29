from pathlib import Path
import hashlib
import os
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT.parent / "install" / "zcu-review2-tests.sh"


class ZCUReview2DeliveryTests(unittest.TestCase):
    def test_rejects_untrusted_archive_before_creating_a_build_directory(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "untrusted.tar.gz"
            source.write_bytes(b"not the pinned source")
            before = set(root.iterdir())
            result = subprocess.run(
                ["bash", str(SCRIPT)],
                env={**os.environ, "ZCU_REVIEW_SOURCE_ARCHIVE": str(source), "TMPDIR": directory,
                     "ZCU_PRIVATE_REHEARSAL": "0"}, capture_output=True, check=False,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(set(root.iterdir()), before)

    def test_rejects_invalid_private_rehearsal_mode(self):
        result = subprocess.run(
            ["bash", str(SCRIPT)],
            env={**os.environ, "ZCU_PRIVATE_REHEARSAL": "production"},
            capture_output=True, check=False,
        )
        self.assertNotEqual(result.returncode, 0)

    def test_replacement_patch_matches_frozen_review_checksum(self):
        self.assertEqual(
            hashlib.sha256((ROOT / "zcu-review2.patch").read_bytes()).hexdigest(),
            "d59f58d0fb267deb94b4ee05b43f9b06b0cbba76f8519ac13faefcbf4d24e8fd",
        )

    def test_security_limits_and_open_peering_are_in_canonical_patch(self):
        patch = (ROOT / "zcu-review2.patch").read_text()
        self.assertIn("upgradedAuxPoWExtraDataSize = uint64(8 * 1024)", patch)
        self.assertIn("auxWorkRetention = 10 * time.Minute", patch)
        self.assertIn("auxWorkLimit     = 256", patch)
        self.assertIn("ZCU uses open public peering", patch)
        self.assertIn("if query.Amount == 0", patch)
        self.assertIn("ZCUUpgradeParametersChecksum", patch)


if __name__ == "__main__":
    unittest.main()
