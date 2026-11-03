"""Package only checksum-verified candidate binaries into a private directory."""
import hashlib
import os
from pathlib import Path
import zipfile

BINARIES = ('iskanderd', 'iskander-cli', 'iskander-tx', 'iskander-wallet')


def package_private(source, destination, ubuntu):
    source, destination = Path(source), Path(destination)
    if ubuntu not in ('22.04', '24.04'):
        raise ValueError('Only Ubuntu 22.04 and 24.04 are supported')
    manifest = {}
    for line in (source / 'SHA256SUMS').read_text().splitlines():
        digest, name = line.split(maxsplit=1)
        manifest[name.lstrip('*')] = digest
    data = {}
    for name in BINARIES:
        data[name] = (source / name).read_bytes()
        if hashlib.sha256(data[name]).hexdigest() != manifest.get(name):
            raise ValueError('Tested binary checksum mismatch: ' + name)
    destination.mkdir(parents=True, exist_ok=True, mode=0o700)
    destination.chmod(0o700)
    archive = destination / ('isk-PRIVATE-MINING-amd-ubuntu' + ubuntu.split('.')[0] + '-v1.1.3.zip')
    temporary = archive.with_suffix('.zip.partial')
    fd = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'wb') as stream, zipfile.ZipFile(stream, 'w', zipfile.ZIP_DEFLATED) as zipped:
        for name, content in data.items():
            entry = zipfile.ZipInfo('archive/artifacts/usr/local/bin/' + name)
            entry.external_attr = (0o100700 << 16)
            entry.compress_type = zipfile.ZIP_DEFLATED
            zipped.writestr(entry, content)
    temporary.chmod(0o600)
    with zipfile.ZipFile(temporary) as zipped:
        for name, content in data.items():
            if zipped.read('archive/artifacts/usr/local/bin/' + name) != content:
                raise ValueError('Archive verification failed: ' + name)
    temporary.replace(archive)
    checksum = archive.with_suffix('.zip.sha256')
    checksum.write_text(hashlib.sha256(archive.read_bytes()).hexdigest() + '  ' + archive.name + '\n')
    checksum.chmod(0o600)
    return archive


if __name__ == '__main__':
    import sys
    print(package_private(*sys.argv[1:]))