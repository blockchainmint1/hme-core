"""Exercise the upgrade's actual archive validator without a running daemon."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile

SCRIPT = Path(__file__).resolve().parents[2] / 'install' / 'isk-mempool-upgrade.sh'
VALIDATOR = SCRIPT.read_text().split("<<'VERIFY'\n", 1)[1].split('\nVERIFY', 1)[0]


class MempoolUpgradeTests(unittest.TestCase):
    def validate(self, **overrides):
        with tempfile.TemporaryDirectory() as directory:
            data = b'fixture executable'
            names = ('iskanderd', 'iskander-cli', 'iskander-tx', 'iskander-wallet')
            manifest = dict(audience='public', ubuntu='24.04', activation=125544,
                            binaries={n: hashlib.sha256(data).hexdigest() for n in names})
            manifest.update(overrides)
            with zipfile.ZipFile(Path(directory) / 'release.zip', 'w') as archive:
                archive.writestr('archive/BUILD-MANIFEST.json', json.dumps(manifest))
                for name in names:
                    archive.writestr('archive/artifacts/usr/local/bin/' + name, data)
            result = subprocess.run(['python3', '-', directory], input=VALIDATOR,
                                    text=True, capture_output=True)
            return result.returncode

    def test_public_24_release_accepted(self):
        self.assertEqual(self.validate(), 0)

    def test_private_mining_rejected(self):
        self.assertNotEqual(self.validate(audience='PRIVATE-MINING'), 0)

    def test_wrong_ubuntu_rejected(self):
        self.assertNotEqual(self.validate(ubuntu='22.04'), 0)

    def test_old_activation_rejected(self):
        self.assertNotEqual(self.validate(activation=125444), 0)

    def test_altered_binary_rejected(self):
        self.assertNotEqual(self.validate(binaries={'iskanderd': '0' * 64}), 0)


if __name__ == '__main__':
    unittest.main()