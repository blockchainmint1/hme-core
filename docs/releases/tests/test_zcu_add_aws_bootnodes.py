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

    def test_core_ids_match_admin_peers_node_ids(self):
        expected = {
            "node2": {"50fae3dfcf30667d", "7d833ca7adf2e154", "f2ed0e85ab58973f"},
            "node1": {"5086a904b050ced7", "7d833ca7adf2e154", "f2ed0e85ab58973f"},
            "node3": {"50fae3dfcf30667d", "5086a904b050ced7", "f2ed0e85ab58973f"},
        }
        found = {}
        for name, core in re.findall(r"NAME=(node\d); CORE='([^']+)'", self.text):
            found[name] = set(core.split())
        self.assertEqual(expected, found)
        enode_key_prefixes = {node[7:23] for node in self.boot.split(",")}
        self.assertTrue(enode_key_prefixes.isdisjoint(set().union(*found.values())))

    def test_public_hash_comparison_retries_six_times(self):
        block = self.text.split("for R in $PUBLIC; do", 1)[1].rsplit("done", 1)[0]
        self.assertIn("seq 1 6", block)
        self.assertIn("sleep 10", block)
        self.assertIn("after six tries", block)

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

    def test_editor_replaces_existing_single_line_private_bootnodes(self):
        editor = re.search(r"<<'PYEDIT'[^\n]*\n(.*?)\nPYEDIT", self.text, re.S).group(1)
        old_boot = "enode://old@10.7.3.195:31347,enode://old@10.7.36.88:31347"
        source = f'#!/bin/bash\nexec /geth --datadir /data --bootnodes "{old_boot}" --http\n'
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "launcher.sh"
            p.write_text(source)
            subprocess.run(["python3", "-c", editor, str(p), self.boot], check=True)
            edited = p.read_text()
            self.assertIn(f'--bootnodes "{self.boot}"', edited)
            self.assertNotIn(old_boot, edited)
            self.assertIn("--datadir /data", edited)
            self.assertIn("--http", edited)
            subprocess.run(["bash", "-n", str(p)], check=True)

    def test_argument_gate_allows_only_bootnode_addition_or_replacement(self):
        checker = re.search(r"<<'PYARGS'[^\n]*\n(.*?)\nPYARGS", self.text, re.S).group(1)
        old = ["/geth", "--datadir", "/data", "--bootnodes", "old", "--http"]
        added = ["/geth", "--bootnodes", self.boot, "--datadir", "/data", "--http"]
        replaced = ["/geth", "--datadir", "/data", "--bootnodes", self.boot, "--http"]
        unexpected = replaced + ["--debug"]
        with tempfile.TemporaryDirectory() as d:
            old_p, new_p = pathlib.Path(d) / "old", pathlib.Path(d) / "new"
            old_p.write_bytes(b"\0".join(x.encode() for x in old))
            for candidate, valid in ((added, True), (replaced, True), (unexpected, False)):
                new_p.write_bytes(b"\0".join(x.encode() for x in candidate))
                result = subprocess.run(["python3", "-c", checker, str(old_p), str(new_p), self.boot])
                self.assertEqual(valid, result.returncode == 0)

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
