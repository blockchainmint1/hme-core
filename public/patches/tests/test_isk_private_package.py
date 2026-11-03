import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('isk_package', Path(__file__).parents[2] / 'install/isk-private-package.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PrivatePackageTests(unittest.TestCase):
    def prepare(self, root):
        source = root / 'source'
        source.mkdir()
        lines = []
        for name in module.BINARIES:
            value = ('tested ' + name).encode()
            (source / name).write_bytes(value)
            lines.append(hashlib.sha256(value).hexdigest() + '  ' + name)
        (source / 'SHA256SUMS').write_text('\n'.join(lines))
        return source

    def test_mining_archive_is_private(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            archive = module.package_private(self.prepare(root), root / 'private', '24.04')
            self.assertIn('PRIVATE-MINING', archive.name)
            self.assertEqual(archive.stat().st_mode & 0o777, 0o600)
            self.assertEqual(archive.parent.stat().st_mode & 0o777, 0o700)

    def test_changed_binary_cannot_be_packaged(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.prepare(root)
            (source / 'iskanderd').write_bytes(b'changed')
            with self.assertRaisesRegex(ValueError, 'checksum mismatch'):
                module.package_private(source, root / 'private', '24.04')
            self.assertFalse((root / 'private').exists())