#!/usr/bin/env python3
"""Pinned private ISK daemon-only upgrade for the inspected yiimp host."""
import getpass
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
import zipfile

SHA = '72bdc2e80a7eda377cf186ff18e6201239f99adeb0af060950cecf67bf372cd8'
OBJECT = '1793747312533-faaffaa5089c5f56-isk-PRIVATE-MINING-amd-ubuntu22-v1.1.3.zip'
NAME = 'isk-PRIVATE-MINING-amd-ubuntu22-v1.1.3.zip'
URL = 'https://core.honest.money/api/public/relay'
ACTIVATION = 125544
BIN = Path('/home/ubuntu/Fork-Upgrade/binaries/isk')
CONF = Path('/home/ubuntu/.iskander/iskander.conf')
DATA = '/home/ubuntu/.iskander'
SERVICE = 'iskanderd.service'
BINARY_HASHES = {
    'iskanderd': '6916d7af4253b23d366cac2a2c533e465e7bbc86e1dcba481807f555211debe8',
    'iskander-cli': 'ac5532deee682158a3e06867d83638f59dfad470a7bbe193bb19e6ae2d57ca64',
    'iskander-tx': '1be69062cea4fc262f74428cdaf14a7ab5f9e73f42555da9f1d1e6b33cd99501',
    'iskander-wallet': 'f44482ab98056c1c49873336cdd1148c338f78f708b513c0c14953e264fe1b16',
}

def require(ok, message):
    if not ok:
        raise RuntimeError(message)

def run(args, timeout=30):
    result = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
    require(result.returncode == 0, 'Command failed: ' + Path(args[0]).name + ' (output withheld to protect settings)')
    return result.stdout.strip()

def validate_archive(path, output):
    require(hashlib.sha256(path.read_bytes()).hexdigest() == SHA, 'Archive checksum mismatch')
    with zipfile.ZipFile(path) as archive:
        expected = {'archive/BUILD-MANIFEST.json'} | {'archive/artifacts/usr/local/bin/' + name for name in BINARY_HASHES}
        require(len(archive.namelist()) == len(expected) and set(archive.namelist()) == expected, 'Unexpected archive layout')
        manifest = json.loads(archive.read('archive/BUILD-MANIFEST.json'))
        require(manifest.get('audience') == 'private', 'Public/non-mining archive refused')
        require(manifest.get('ubuntu') == '22.04', 'Wrong Ubuntu build')
        require(manifest.get('activation') == ACTIVATION, 'Wrong activation height')
        require(manifest.get('source') == '91e9fe79d3f08faee992617398a8d8e9a711d62a', 'Wrong source')
        require(manifest.get('patch_sha256') == 'c15c0c9de9ce149160602a92bb3398cf73f3ea19e05237786c23d66a8ae890da', 'Wrong patch')
        require(manifest.get('binaries') == BINARY_HASHES, 'Wrong binary manifest')
        for name, checksum in BINARY_HASHES.items():
            info = archive.getinfo('archive/artifacts/usr/local/bin/' + name)
            require(info.file_size <= 200 * 1024 * 1024, 'Oversized binary')
            content = archive.read(info)
            require(hashlib.sha256(content).hexdigest() == checksum, 'Binary checksum mismatch: ' + name)
            (output / name).write_bytes(content)
            (output / name).chmod(0o755)

def rpc(method, *args):
    return run(['sudo', '-H', '-u', 'ubuntu', str(BIN / 'iskander-cli'), '-conf=' + str(CONF), '-datadir=' + DATA, method, *args])

def pid():
    return int(run(['systemctl', 'show', SERVICE, '--property=MainPID', '--value']) or '0')

def siblings():
    result = {}
    for proc in Path('/proc').iterdir():
        if not proc.name.isdigit():
            continue
        try:
            exe = os.readlink(proc / 'exe')
            if Path(exe).name in ('stratum', 'texitcoind', 'litecoind', 'dogecoind'):
                result[proc.name] = (exe, (proc / 'stat').read_text().rsplit(')', 1)[1].split()[19])
        except OSError:
            pass
    return result

def atomic_copy(source, destination):
    temporary = destination.with_name(destination.name + '.hme-new')
    shutil.copy2(source, temporary)
    temporary.chmod(0o755)
    os.replace(temporary, destination)

def clean_stop():
    old = pid()
    require(old > 0, 'ISK process missing')
    restart = run(['systemctl', 'show', SERVICE, '--property=Restart', '--value'])
    require(restart in ('no', 'on-failure', 'on-abnormal', 'on-abort'), 'Service auto-restart policy needs review; no stop attempted')
    rpc('stop')
    deadline = time.monotonic() + 600
    while Path('/proc', str(old)).exists() and time.monotonic() < deadline:
        time.sleep(2)
    require(not Path('/proc', str(old)).exists(), 'ISK has not exited cleanly; no binary swap and no forced kill')
    require(pid() == 0, 'ISK restarted unexpectedly; no binary swap')
    run(['systemctl', 'stop', SERVICE], timeout=30)

def main():
    os.umask(0o077)
    require(os.geteuid() == 0, 'Run with sudo')
    require(os.uname().nodename == 'ip-172-31-83-232', 'Wrong host: this command is only for the inspected yiimp server')
    release = Path('/etc/os-release').read_text()
    require('VERSION_ID="22.04"' in release and 'ID=ubuntu' in release, 'Ubuntu 22.04 required')
    require(os.uname().machine == 'x86_64', 'amd64 required')
    require(CONF.is_file() and (BIN / 'iskander-cli').is_file(), 'Inspected settings or CLI missing')
    require(pid() > 0 and os.readlink(Path('/proc', str(pid()), 'exe')) == str(BIN / 'iskanderd'), 'Running executable differs from inspected daemon')
    require(run(['systemctl', 'show', SERVICE, '--property=User', '--value']) == 'ubuntu', 'Unexpected service user')
    before = json.loads(rpc('getblockchaininfo'))
    require(before.get('chain') == 'main' and before.get('initialblockdownload') is False, 'ISK is not synced on mainnet')
    require(max(before['blocks'], before['headers']) < ACTIVATION, 'Activation reached: old-version rollback is unsafe; stop for review')
    untouched = siblings()
    require(any(Path(exe).name == 'stratum' for exe, _ in untouched.values()), 'Stratum not found; wrong pool state')
    config_bytes = CONF.read_bytes()
    work = Path(tempfile.mkdtemp(prefix='isk-pool-v113-', dir='/root'))
    print('Private backup/staging folder:', work, flush=True)
    archive = work / NAME
    key = getpass.getpass('Transfer key (hidden): ').strip()
    require(key and all(c in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-.=' for c in key), 'Invalid transfer-key format')
    curl_config = 'header = "x-relay-token: ' + key + '"\n'
    def transfer(args):
        result = subprocess.run(['curl', '--silent', '--show-error', '--fail', '--proto', '=https', '--connect-timeout', '20', '--max-time', '600', '--config', '-', *args], input=curl_config, capture_output=True, text=True)
        require(result.returncode == 0, 'Protected transfer failed; ISK and stratum unchanged')
        return result.stdout
    response = json.loads(transfer([URL + '?name=' + NAME + '&format=json']))
    require(response.get('path') == OBJECT, 'Unexpected stored archive; nothing downloaded')
    signed = response.get('download_url', '')
    require(signed.startswith('https://'), 'Invalid protected download')
    result = subprocess.run(['curl', '--silent', '--show-error', '--fail', '--proto', '=https', '--connect-timeout', '20', '--max-time', '600', '--output', str(archive), '--url', signed], capture_output=True)
    require(result.returncode == 0, 'Private download failed; services unchanged')
    stage = work / 'new'
    stage.mkdir()
    validate_archive(archive, stage)
    for name in ('iskanderd', 'iskander-cli'):
        require('not found' not in run(['ldd', str(stage / name)]), 'Missing libraries; no services stopped')
        require('1.1.3' in run([str(stage / name), '--version']), 'Candidate version mismatch')
    backup = work / 'backup'
    backup.mkdir()
    for name in ('iskanderd', 'iskander-cli'):
        shutil.copy2(BIN / name, backup / name)
    shutil.copy2(CONF, backup / 'iskander.conf')
    (backup / 'service.txt').write_text(run(['systemctl', 'cat', SERVICE]))
    transfer(['--request', 'DELETE', URL + '?path=' + OBJECT])
    print('Private archive verified and removed from transfer storage; original build and local backup remain.', flush=True)
    clean_stop()
    swapped = False
    try:
        swapped = True
        for name in ('iskanderd', 'iskander-cli'):
            atomic_copy(stage / name, BIN / name)
        run(['systemctl', 'start', SERVICE], timeout=60)
        deadline = time.monotonic() + 180
        chain = None
        while time.monotonic() < deadline:
            try:
                chain = json.loads(rpc('getblockchaininfo'))
                break
            except (RuntimeError, subprocess.TimeoutExpired):
                time.sleep(3)
        require(chain is not None, 'Upgraded RPC did not start')
        network = json.loads(rpc('getnetworkinfo'))
        require('1.1.3' in network.get('subversion', ''), 'Live version mismatch')
        require(chain['blocks'] >= before['blocks'], 'Height went backwards')
        for method in ('getblocktemplate', 'submitblock', 'createauxblock', 'submitauxblock'):
            require(method in rpc('help', method), 'Mining RPC missing: ' + method)
        require(siblings() == untouched, 'Another coin or stratum process changed; inspect before proceeding')
        require(CONF.read_bytes() == config_bytes, 'Configuration changed unexpectedly')
        print('ISK POOL UPGRADE CHECKS PASSED')
        print('Version:', network['subversion'], 'Height:', chain['blocks'], 'Headers:', chain['headers'], 'Peers:', network['connections'])
        print('Warnings:', chain.get('warnings') or network.get('warnings') or 'none')
        print('Mining RPCs present; stratum and other coin processes unchanged. Backup:', backup)
    except Exception:
        if swapped:
            try:
                current = json.loads(rpc('getblockchaininfo'))
                require(max(current['blocks'], current['headers']) < ACTIVATION, 'Cannot roll back across activation')
                clean_stop()
                for name in ('iskanderd', 'iskander-cli'):
                    atomic_copy(backup / name, BIN / name)
                run(['systemctl', 'start', SERVICE], timeout=60)
                print('Old ISK binaries restored; verify its status. Stratum not touched.')
            except Exception:
                print('Automatic rollback could not be safely completed; do not force-stop or install the public build. Backup:', backup)
        raise

if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('STOP:', str(error))
        raise SystemExit(1)