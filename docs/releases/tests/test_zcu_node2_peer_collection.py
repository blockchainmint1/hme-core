"""Exercise the runbook's actual console expression and shell normalization."""
import json
from pathlib import Path
import re
import subprocess
import tempfile
import unittest

RUNBOOK = Path(__file__).resolve().parents[1] / "zcu-node2-phase1-runbook-2026-12-08.md"
PEERS = [
    "50fae3dfcf30667d345372bf3570f786b4e94fcbdf78e4208c04d33c34fd013b",
    "7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69",
    "c4cac9c1a0d5886dd4551ee836e328b3ad473fcad156da439d46a05c46f2a9ca",
    "f2ed0e85ab58973f341d4e455c3e8948bf1bb30201076b6dc6a1f20f54f3be7c",
]


def collect(line, peers):
    expression = re.search(r"--exec '([^']+)'", line)
    if expression is None:
        raise ValueError("missing console expression")
    # Geth's console formats a returned string as a quoted, escaped string.
    script = "const admin = " + json.dumps({"peers": [{"id": p} for p in peers]})
    script += "; console.log(JSON.stringify(" + expression.group(1) + "));"
    console = subprocess.run(["node", "-e", script], check=True, capture_output=True, text=True)
    pipeline = line.split(" | ", 1)[1]
    normalization = pipeline.split(" | sudo tee", 1)[0].split(" > /tmp/p1peers", 1)[0]
    result = subprocess.run(["bash", "-c", "set -euo pipefail; " + normalization],
                            input=console.stdout, check=True, capture_output=True, text=True)
    return result.stdout


class PeerCollectionTests(unittest.TestCase):
    def setUp(self):
        self.collectors = [line for line in RUNBOOK.read_text().splitlines()
                           if "admin.peers.map" in line]
        self.assertEqual(len(self.collectors), 2)

    def test_four_peers_count_as_four_in_both_steps(self):
        for collector in self.collectors:
            with self.subTest(collector=collector):
                result = collect(collector, PEERS)
                self.assertEqual(result.splitlines(), sorted(PEERS))
                count = subprocess.run(["grep", "-c", "."], input=result,
                                       check=True, capture_output=True, text=True)
                self.assertEqual(count.stdout.strip(), "4")

    def test_three_peers_do_not_pass_four_peer_gate(self):
        for collector in self.collectors:
            self.assertEqual(len(collect(collector, PEERS[:3]).splitlines()), 3)

    def test_same_identities_match_despite_order_and_changed_peer_differs(self):
        baseline = collect(self.collectors[0], PEERS)
        self.assertEqual(baseline, collect(self.collectors[1], list(reversed(PEERS))))
        changed = PEERS[:3] + ["a" * 64]
        self.assertNotEqual(baseline, collect(self.collectors[1], changed))


class BackupAndHeadTests(unittest.TestCase):
    def test_checksum_inputs_work_without_caller_glob_expansion(self):
        line = next(line for line in RUNBOOK.read_text().splitlines()
                    if line.startswith('sudo sha256sum "$D'))
        names = ["geth.orig", "start-mainnet-geth.sh.orig", "unit.orig", "start-mainnet-geth.sh.new"]
        with tempfile.TemporaryDirectory() as directory:
            for name in names:
                (Path(directory) / name).write_text(name)
            # A caller unable to list a root-only directory passes wildcards
            # through literally, just as disabling shell globbing does here.
            script = 'set -euo pipefail; set -f; sudo(){ "$@"; }; D="$1"; ' + line
            result = subprocess.run(["bash", "-c", script, "test", directory],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            manifest = (Path(directory) / "SHA256SUMS").read_text().splitlines()
            self.assertEqual(len(manifest), 4)
            self.assertEqual([Path(row.split("  ", 1)[1]).name for row in manifest], names)
            (Path(directory) / "unit.orig").unlink()
            missing = subprocess.run(["bash", "-c", script, "test", directory],
                                     capture_output=True, text=True)
            self.assertNotEqual(missing.returncode, 0)

    def test_saved_head_supports_numeric_block_progress_check(self):
        line = next(line for line in RUNBOOK.read_text().splitlines()
                    if 'sudo tee "$D/head.baseline"' in line)
        normalization = line.split(" | ", 1)[1].split(" | sudo tee", 1)[0]
        raw = json.dumps("73144 0x4022be6dc24639beeadaeeb53577547b59a5e80cd3fdd22c44fb7bc169c36f88") + "\n"
        saved = subprocess.run(["bash", "-c", normalization], input=raw,
                               check=True, capture_output=True, text=True).stdout
        progress = subprocess.run(["bash", "-c", 'read -r b0 hash; [ 73145 -gt "$b0" ]'],
                                  input=saved, capture_output=True, text=True)
        self.assertEqual(progress.returncode, 0, progress.stderr)
        self.assertEqual(saved.split()[0], "73144")


if __name__ == "__main__":
    unittest.main()