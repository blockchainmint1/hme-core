"""Check the selected release heights in the delivered ISK patch."""
import pathlib
import re
import unittest


PATCH = (pathlib.Path(__file__).resolve().parents[1] / 'isk-v1.1.3.patch').read_text()


class ActivationTests(unittest.TestCase):
    def test_payout_activation(self):
        heights = re.findall(r'^\+\s*consensus\.nCoinbaseAddressV3Height = (\d+);', PATCH, re.M)
        self.assertEqual([int(h) for h in heights], [125444, 2147483647, 2147483647])

    def test_lwma_activation(self):
        heights = re.findall(r'^\+\s*consensus\.nLwmaHeight = (\d+);', PATCH, re.M)
        self.assertEqual([int(h) for h in heights], [125444, 2147483647, 150])


if __name__ == '__main__':
    unittest.main()