import pathlib
import re
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[3]
SCRIPT = ROOT / "docs/releases/zcu-add-aws-bootnodes-2026-12-10.sh"


class BootnodeScriptTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = SCRIPT.read_text()
        cls.boot = re.search(r"^BOOT='([^']+)'", cls.text, re.M).group(1)

    def test_script_syntax_and_three_aws_bootnodes_only(self):
        subprocess.run(["bash", "-n", str(SCRIPT)], check=True)
        nodes = self.boot.split(",")
        self.assertEqual(3, len(nodes))
        self.assertEqual(
            ["34.203.169.66:31347", "34.204.141.211:31347", "52.54.211.140:31347"],
            [node.rsplit("@", 1)[1] for node in nodes],
        )
        self.assertNotIn("165.232.175.40", self.boot)
        self.assertNotIn("discport=0", self.boot)

    def test_editor_handles_continuation_and_array_wrappers(self):
        editor = re.search(r"<<'PYEDIT'[^\n]*\n(.*?)\nPYEDIT", self.text, re.S).group(1)
        samples = [
            '#!/bin/bash\nexec /geth \\\n  --datadir /data \\\n  --http\n',
            '#!/bin/bash\nargs=(\n  --datadir /data\n  --http\n)\n',
        ]
        for source in samples:
            with self.subTest(source=source), tempfile.TemporaryDirectory() as d:
                p = pathlib.Path(d) / "launcher.sh"
                p.write_text(source)
                subprocess.run(["python3", "-c", editor, str(p), self.boot], check=True)
                edited = p.read_text()
                self.assertEqual(1, edited.count("--bootnodes"))
                self.assertIn(self.boot, edited)
                self.assertEqual(1, edited.count("--datadir"))
                subprocess.run(["bash", "-n", str(p)], check=True)

    def test_editor_refuses_unknown_wrapper_shape(self):
        editor = re.search(r"<<'PYEDIT'[^\n]*\n(.*?)\nPYEDIT", self.text, re.S).group(1)
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "launcher.sh"
            original = '#!/bin/bash\nexec /geth --datadir /data --http\n'
            p.write_text(original)
            result = subprocess.run(["python3", "-c", editor, str(p), self.boot])
            self.assertNotEqual(0, result.returncode)
            self.assertEqual(original, p.read_text())


if __name__ == "__main__":
    unittest.main()
