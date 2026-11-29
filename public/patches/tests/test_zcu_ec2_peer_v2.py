from pathlib import Path
import os
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[3]
SCRIPT = ROOT / 'public/install/zcu-ec2-peer-rehearsal-v2.sh'


class PeerRehearsalV2Tests(unittest.TestCase):
    def test_patch_changes_only_test_timeout(self):
        script = SCRIPT.read_text()
        patch = script.split("<<'PATCH'\n", 1)[1].split('\nPATCH', 1)[0]
        removed = [line for line in patch.splitlines() if line.startswith('-') and not line.startswith('---')]
        added = [line for line in patch.splitlines() if line.startswith('+') and not line.startswith('+++')]
        self.assertEqual(removed, ['-\tctx, cancel := context.WithTimeout(context.Background(), 7*time.Minute)'])
        self.assertEqual(added, ['+\tctx, cancel := context.WithTimeout(context.Background(), 20*time.Minute)'])
        self.assertEqual([line for line in patch.splitlines() if line.startswith('+++')],
                         ['+++ b/eth/zcu_upgrade_rehearsal_test.go'])

    def test_cleanup_removes_read_only_modules_and_preserves_failure(self):
        script = SCRIPT.read_text()
        cleanup = 'cleanup() {' + script.split('cleanup() {', 1)[1].split('\ntrap cleanup EXIT', 1)[0]
        with tempfile.TemporaryDirectory() as directory:
            work = Path(directory) / 'work'
            module = work / 'go-path/pkg/mod/example'
            module.mkdir(parents=True)
            (module / 'source.go').write_text('package example\n')
            (module / 'source.go').chmod(0o444)
            module.chmod(0o555)
            result = subprocess.run(['bash', '-c', 'set -Eeuo pipefail\n' + cleanup +
                                     '\ntrap cleanup EXIT\nexit 7'],
                                    env={**os.environ, 'WORK': str(work), 'LOG': str(Path(directory) / 'log')},
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 7)
            self.assertFalse(work.exists())

    def test_source_checksum_is_enforced_before_extraction(self):
        script = SCRIPT.read_text()
        self.assertLess(script.index('"$SOURCE_SHA256" "$SOURCE_ARCHIVE" | sha256sum --check --strict'),
                        script.index('tar -xzf'))
        self.assertIn("SOURCE_SHA256='95636ee30bbfc205aebb7264564783e2bc52ee2001b3134193c822277e6f0254'", script)


if __name__ == '__main__':
    unittest.main()