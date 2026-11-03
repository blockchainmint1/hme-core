#!/usr/bin/env python3
"""Guard tests for the ISK v1.1.3 release-publish and new-node install scripts."""
import ast
import pathlib
import re
import subprocess
import tempfile
import unittest

RELEASE = pathlib.Path("/mnt/documents/isk-node2-release-v113-public24-v2.sh")
INSTALL = pathlib.Path("/mnt/documents/isk-new-node-install-v113-24-v2.sh")
PUBLIC_ZIP = "isk-amd-ubuntu24-v1.1.3.zip"
PAYOUT = "KLajK41L4iswXWwP3YckFePYRnxWNKCdtc"


def inner(script_text, marker):
    match = re.search(r"<<'%s'\n(.*?)\n%s\n" % (marker, marker), script_text, re.S)
    assert match, "heredoc %s missing" % marker
    return match.group(1)


def bash_syntax_ok(text):
    with tempfile.NamedTemporaryFile("w", suffix=".sh", delete=False) as handle:
        handle.write(text)
        path = handle.name
    result = subprocess.run(["bash", "-n", path], capture_output=True, text=True)
    return result.returncode == 0, result.stderr


def python_blocks_ok(text):
    """Every embedded python heredoc must parse."""
    for name, body in re.findall(r"python3(?: -)? <<'([A-Z_]+)'\n(.*?)\n\1\n", text, re.S):
        try:
            ast.parse(body)
        except SyntaxError as error:
            return False, "%s: %s" % (name, error)
    return True, ""


class TestReleaseScript(unittest.TestCase):
    def setUp(self):
        self.script = RELEASE.read_text()
        self.body = inner(self.script, "ISK_RELEASE")

    def test_only_the_public_archive_is_uploaded(self):
        self.assertNotIn("PRIVATE-MINING", self.script)
        self.assertIn("ZIPNAME='%s'" % PUBLIC_ZIP, self.script)
        self.assertIn('SHANAME = NAME + \'.sha256\'', self.body)
        self.assertIn('"$ZIPNAME.sha256"', self.body)
        self.assertNotIn("isk-amd-ubuntu22", self.script)

    def test_master_must_carry_the_tested_change_before_tagging(self):
        for needle in (
            'strCoinbaseAddressV3 = "%s"' % PAYOUT,
            "nCoinbaseAddressV3Height = 125544",
            "nLwmaHeight = 125544",
            "define(_CLIENT_VERSION_REVISION, 3)",
            "node-isk.honest.money",
        ):
            self.assertIn(needle, self.body)

    def test_activation_height_is_125544_and_never_125444(self):
        self.assertNotIn("125444", self.script)
        self.assertIn("125544", self.script)

    def test_tag_guard_and_manifest_checks(self):
        self.assertIn("refs/tags/v1.1.3", self.body)
        self.assertIn("patch_sha256'] == 'c15c0c9de9ce149160602a92bb3398cf73f3ea19e05237786c23d66a8ae890da'", self.body)
        self.assertIn("m['audience'] == 'public'", self.body)

    def test_shell_and_python_syntax(self):
        ok, err = bash_syntax_ok(self.body)
        self.assertTrue(ok, err)

    def test_upload_reads_archive_after_changing_to_repo(self):
        import os
        import zipfile
        from unittest.mock import patch
        body = inner(self.script, "ISK_RELEASE_PY")
        setup = body.split("data = json.dumps", 1)[0]
        with tempfile.TemporaryDirectory() as archive, tempfile.TemporaryDirectory() as repo:
            root = pathlib.Path(archive)
            (root / (PUBLIC_ZIP + '.sha256')).write_text('verified-checksum-line')
            previous = os.getcwd()
            try:
                os.chdir(repo)
                with patch.dict(os.environ, ISK_RELEASE_ARCHIVE_DIR=archive, GITHUB_TOKEN='test-only'):
                    namespace = {}
                    exec(setup, namespace)
                self.assertEqual(namespace['sha_line'], 'verified-checksum-line')
                self.assertEqual(namespace['ARCHIVES'], root)
            finally:
                os.chdir(previous)

    def test_existing_tag_is_checked_not_overwritten(self):
        self.assertIn("git rev-parse 'v1.1.3^{commit}'", self.body)
        self.assertIn('[ "$TAG_COMMIT" = "$MASTER_COMMIT" ]', self.body)
        self.assertNotIn('git push --force', self.body)
        ok, err = python_blocks_ok(self.body)
        self.assertTrue(ok, err)


class TestInstallScript(unittest.TestCase):
    def setUp(self):
        self.script = INSTALL.read_text()
        self.body = inner(self.script, "ISK_INSTALL")

    def test_downloads_and_verifies_the_published_release(self):
        self.assertIn("BASE='https://github.com/blockchainmint1/iskandercoin/releases/download/v1.1.3'", self.body)
        self.assertIn('-o ' + PUBLIC_ZIP + ' "$BASE/' + PUBLIC_ZIP + '"', self.body)
        self.assertIn('-o ' + PUBLIC_ZIP + '.sha256 "$BASE/' + PUBLIC_ZIP + '.sha256"', self.body)
        self.assertIn("sha256sum -c isk-amd-ubuntu24-v1.1.3.zip.sha256", self.body)

    def test_installs_all_four_binaries_and_checks_libraries(self):
        self.assertIn("for B in iskanderd iskander-cli iskander-tx iskander-wallet; do", self.body)
        self.assertIn('install -m 0755 "archive/artifacts/usr/local/bin/$B" "/usr/local/bin/$B"', self.body)
        self.assertIn("grep 'not found'", self.body)

    def test_config_is_local_only_with_generated_password(self):
        self.assertIn("RPCPASS=", self.body)
        self.assertIn("rpcbind=127.0.0.1", self.body)
        self.assertIn("rpcallowip=127.0.0.1", self.body)
        self.assertIn("port=25366", self.body)
        self.assertIn("listenonion=0", self.body)

    def test_daemon_user_can_traverse_private_settings_folder(self):
        import os
        import pwd
        import shutil
        account = pwd.getpwnam('nobody')
        lines = [line for line in self.body.splitlines() if line in (
            'chown root:iskander /etc/iskandercoin',
            'chmod 750 /etc/iskandercoin',
            'chown root:iskander /etc/iskandercoin/iskandercoin.conf',
            'chmod 640 /etc/iskandercoin/iskandercoin.conf',
        )]
        with tempfile.TemporaryDirectory() as tmp:
            os.chmod(tmp, 0o755)
            folder = pathlib.Path(tmp) / 'settings'
            folder.mkdir(mode=0o700)
            config = folder / 'iskandercoin.conf'
            config.write_text('test settings')
            commands = '\n'.join(lines).replace('/etc/iskandercoin', str(folder)).replace('root:iskander', '0:%s' % account.pw_gid)
            subprocess.run(['bash', '-eu', '-c', commands], check=True)
            result = subprocess.run(['setpriv', '--reuid', str(account.pw_uid), '--regid', str(account.pw_gid), '--clear-groups', 'cat', str(config)], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stdout, 'test settings')
            self.assertEqual(folder.stat().st_mode & 0o777, 0o750)
            self.assertEqual(config.stat().st_mode & 0o777, 0o640)

    def test_service_and_no_firewall_changes(self):
        self.assertIn("iskandercoind.service", self.body)
        self.assertIn("User=iskander", self.body)
        self.assertIn("-datadir=/var/lib/iskandercoin", self.body)
        self.assertNotIn("ufw allow", self.body)
        self.assertNotIn("ufw enable", self.body)

    def test_no_stale_height_and_syntax(self):
        self.assertNotIn("125444", self.script)
        ok, err = bash_syntax_ok(self.body)
        self.assertTrue(ok, err)
        ok, err = python_blocks_ok(self.body)
        self.assertTrue(ok, err)


if __name__ == "__main__":
    unittest.main()
