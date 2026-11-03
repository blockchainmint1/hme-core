"""Execute the real version guard with os-release's VERSION overwrite."""
from pathlib import Path
import subprocess
import tempfile
import unittest


class UbuntuVersionTests(unittest.TestCase):
    def check_guard(self, actual, expected):
        script = (Path(__file__).resolve().parents[2] / 'install/isk-three-builds-125544.sh').read_text()
        inside = script.split("cat > inside.sh <<'INSIDE'\n", 1)[1]
        guard = inside.split('apt-get ', 1)[0]
        with tempfile.TemporaryDirectory() as directory:
            fixture = Path(directory) / 'os-release'
            fixture.write_text(f'ID=ubuntu\nVERSION_ID="{actual}"\nVERSION="{actual} LTS (Noble Numbat)"\n')
            guard = guard.replace('/etc/os-release', str(fixture))
            return subprocess.run(['bash', '-c', guard, 'guard', expected], capture_output=True).returncode

    def test_24_accepts_24_despite_display_version(self):
        self.assertEqual(self.check_guard('24.04', '24.04'), 0)

    def test_22_accepts_22_despite_display_version(self):
        self.assertEqual(self.check_guard('22.04', '22.04'), 0)

    def test_24_rejects_22(self):
        self.assertNotEqual(self.check_guard('22.04', '24.04'), 0)


if __name__ == '__main__':
    unittest.main()