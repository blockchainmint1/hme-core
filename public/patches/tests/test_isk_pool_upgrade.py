import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

spec = importlib.util.spec_from_file_location('pool', Path(__file__).parents[2] / 'install/isk-pool-upgrade.py')
pool = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pool)

class PoolArchiveTests(unittest.TestCase):
    def validate(self, audience='private', ubuntu='22.04', activation=125544, corrupt=False):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = root / 'candidate.zip'
            hashes = {name: hashlib.sha256(name.encode()).hexdigest() for name in pool.BINARY_HASHES}
            manifest = {'audience': audience, 'ubuntu': ubuntu, 'activation': activation,
                        'source': '91e9fe79d3f08faee992617398a8d8e9a711d62a',
                        'patch_sha256': 'c15c0c9de9ce149160602a92bb3398cf73f3ea19e05237786c23d66a8ae890da', 'binaries': hashes}
            with zipfile.ZipFile(archive, 'w') as bundle:
                bundle.writestr('archive/BUILD-MANIFEST.json', json.dumps(manifest))
                for name in hashes:
                    bundle.writestr('archive/artifacts/usr/local/bin/' + name, b'altered' if corrupt else name.encode())
            output = root / 'new'
            output.mkdir()
            with patch.object(pool, 'SHA', hashlib.sha256(archive.read_bytes()).hexdigest()), patch.object(pool, 'BINARY_HASHES', hashes):
                pool.validate_archive(archive, output)
            self.assertEqual((output / 'iskanderd').read_bytes(), b'iskanderd')

    def test_accept_private_ubuntu22_activation125544(self):
        self.validate()

    def test_reject_public_non_mining(self):
        with self.assertRaisesRegex(RuntimeError, 'Public/non-mining'):
            self.validate(audience='public')

    def test_reject_ubuntu24(self):
        with self.assertRaisesRegex(RuntimeError, 'Wrong Ubuntu'):
            self.validate(ubuntu='24.04')

    def test_reject_superseded_activation125444(self):
        with self.assertRaisesRegex(RuntimeError, 'Wrong activation'):
            self.validate(activation=125444)

    def test_reject_altered_binary(self):
        with self.assertRaisesRegex(RuntimeError, 'Binary checksum mismatch'):
            self.validate(corrupt=True)

if __name__ == '__main__':
    unittest.main()