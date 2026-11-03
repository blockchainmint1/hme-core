import importlib.util
from pathlib import Path
import unittest

path = Path(__file__).resolve().parents[2] / 'install/isk-release-matrix.py'
spec = importlib.util.spec_from_file_location('matrix', path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class MatrixTests(unittest.TestCase):
    def test_three_requested_variants(self):
        self.assertEqual([(v, m) for v, m, _ in module.MATRIX],
                         [('22.04', 'private'), ('22.04', 'public'), ('24.04', 'public')])

    def test_private_22_allows_mining(self):
        self.assertEqual(module.build_flags('22.04', 'private'), ())

    def test_public_22_blocks_mining(self):
        self.assertEqual(module.build_flags('22.04', 'public'), ('--enable-feature=block-all-mining',))

    def test_public_24_blocks_mining(self):
        self.assertEqual(module.build_flags('24.04', 'public'), ('--enable-feature=block-all-mining',))


if __name__ == '__main__':
    unittest.main()