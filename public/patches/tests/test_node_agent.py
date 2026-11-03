"""Exercise the real reporter with a fake local daemon and transport."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

AGENT = Path(__file__).resolve().parents[2] / 'install/node-agent.sh'


class NodeAgentTests(unittest.TestCase):
    def report(self, asset, enrolled=True):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            cli = root / 'cli'
            cli.write_text('''#!/bin/bash
case "${@: -1}" in
getnetworkinfo) echo '{"subversion":"/IskanderCore:1.1.3/","connections":4}' ;;
getblockchaininfo) echo '{"blocks":125500,"headers":125500,"bestblockhash":"abc"}' ;;
omni_getinfo) echo '{"block":125500,"omnicoreversion":"0.9.1"}' ;;
omni_createpayload_sendtomany) echo 'unknown command' >&2; exit 1 ;;
*) echo '{}' ;;
esac
''')
            cli.chmod(0o755)
            capture = root / 'payload.json'
            curl = root / 'curl'
            curl.write_text('''#!/bin/bash
while [ "$#" -gt 0 ]; do
  if [ "$1" = "-d" ]; then printf '%s' "$2" > "$CAPTURE"; echo '{"ok":true}'; exit 0; fi
  shift
done
echo '192.0.2.1'
''')
            curl.chmod(0o755)
            systemctl = root / 'systemctl'
            systemctl.write_text('#!/bin/bash\necho active\n')
            systemctl.chmod(0o755)
            token = root / 'token'
            if enrolled:
                token.write_text('test-only-credential')
                token.chmod(0o600)
            env = dict(os.environ, PATH=f'{root}:'+os.environ['PATH'],
                       NODE_CLI=str(cli), NODE_DAEMON=str(cli),
                       NODE_CONF=str(root/'missing.conf'), NODE_DATADIR=str(root),
                       NODE_KEY='isk-test-node', ASSET=asset, CAPTURE=str(capture),
                       NODE_REPORT_TOKEN_FILE=str(token))
            result = subprocess.run(['bash', str(AGENT), 'report'], env=env,
                                    capture_output=True, text=True, timeout=30)
            payload = json.loads(capture.read_text()) if capture.exists() else None
            return result, payload

    def test_isk_collects_height_and_standard_port(self):
        result, payload = self.report('ISK')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(payload['asset'], 'ISK')
        self.assertEqual(payload['blocks'], '125500')
        self.assertEqual(payload['listen_port'], '25366')
        self.assertEqual(payload['extra']['node_kind'], 'isk')
        self.assertEqual(payload['node_key'], 'isk-test-node')

    def test_isk_missing_multisend_is_not_a_health_warning(self):
        result, payload = self.report('ISK')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(payload['has_send_to_many'])
        self.assertEqual(payload['warnings'], 0)
        self.assertEqual(payload['verdict'], 'ok')

    def test_txc_still_requires_multisend(self):
        result, payload = self.report('TXC')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(payload['listen_port'], '15740')
        self.assertEqual(payload['warnings'], 1)

    def test_unenrolled_node_does_not_post(self):
        result, payload = self.report('ISK', enrolled=False)
        self.assertNotEqual(result.returncode, 0)
        self.assertIsNone(payload)


if __name__ == '__main__':
    unittest.main()