#!/usr/bin/env bash
# Paste on node2 only. Three isolated builds; no live-node installation or upload.
sudo bash <<'ISK_THREE_START'
set -euo pipefail
umask 077
. /etc/os-release
[ "$ID" = ubuntu ] && [[ "$VERSION_ID" = 22.04 || "$VERSION_ID" = 24.04 ]] || { echo 'STOP: Ubuntu 22.04 or 24.04 required'; exit 1; }
[ "$(dpkg --print-architecture)" = amd64 ] || { echo 'STOP: amd64 required'; exit 1; }
[ "$(df -Pk /root | awk 'NR==2 {print $4}')" -ge 31457280 ] || { echo 'STOP: need 30 GiB free disk; nothing deleted'; exit 1; }
[ "$(awk '/MemAvailable/ {print $2}' /proc/meminfo)" -ge 1048576 ] || { echo 'STOP: need 1 GiB available RAM; no live-node changes'; exit 1; }
for UNIT in isk-v113-build isk-v113-checks isk-v113-block-tests isk-v113-final isk-v113-three isk-v113-public24 isk-v113-public24-resume; do
 if systemctl is-active --quiet "$UNIT.service"; then echo "STOP: $UNIT is still running"; exit 1; fi
done
RUN=$(mktemp -d /root/isk-v113-three-125544-XXXXXXXX)
cd "$RUN"
python3 - <<'PAYLOADS'
import base64,gzip,hashlib
from pathlib import Path
data=gzip.decompress(base64.b64decode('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'))
assert hashlib.sha256(data).hexdigest()=='c15c0c9de9ce149160602a92bb3398cf73f3ea19e05237786c23d66a8ae890da'
Path('upgrade.patch').write_bytes(data)
data=gzip.decompress(base64.b64decode('H4sIAAAAAAAC/7VWXW/aMBR976+420OVrCxNgKJC9yGashXBKCt03TRNkYk98AAnsx2Saup/303MV9eyVdOWh+Ak95xz7/XxFYeH0BbhLKGMwugG4igNNFNaOWEcAxegJwy4imZEY0B70IGQCMopPsIo4TPq7J1eXAyGwZv2x+HVZSsYtvBhcNUetiyupkESjyWhzHCW4JQoHg5xzcV4wHQS23tLfPNqeGHAfnPQsmJyEyU6UCnX4SQYRYmgRN7Yez/2AK8wEkoDSXQEMZFkruAl+JJhUv6EcNEv3lnP5oGIKHOIHKO0j9rbnxuNd812zz7ZIuQCSUPNF0TzSCCnIX/+6i3TPkYwoRJl2Y7wIy5GSNekVDKlPlTOGR9PtOEy9fjnLb8TtN5fNbvWhrMEXvnoqFq1d4VuKV6y7wmXjP4itsUGz8GzS/C0052Kcfa1Xsn80XF9Wq9VejJNL9+dJYtskfl97+zpvxE0YuRbp+p1q1ylH6/TfuVTOH3D+p8uRXbd6/hUh/9IDA5W1T1G8HaHkWbpnASFLtNMqv/soJxwv1gXXtlpoV0NWiMd0Y/SIeoyPYhJiMcFrXPsPgbYxYqbCybJGFHXXNAoLUHt0VBj5d1GtZ5sAG1ViOVbxqwCULEfQPwOULX/tHksQ08EuuiFCnD63BsHxTZuN/0vd/LhXXqwPyhS88x3pWmjsWChjuQL/3QWhdO2oCx7BaN8rayad8ciiVB8LHCY5tNmxHWer5t5oUtCr7qkJJLrSZBgRPmoBqZ088WsnUGe5xyNoa2cYilg1M8ZDlwJgmVLzNdIgrWZcIrhmipowI+6W7iqBJUa3squ697aYHq6BuYQnud4gj8vsGxcHBzw7bj8MsV+5l+cOJZsgQAOr2F/9TofVV9QUiSzWazlyQ6sWHeX7wwZ8jnDAK/mLi8cFByereraiTs1vc77tYm5Xa/yfq3JDcwZkXCaz/vi7cF9hXVTa9VAQ1rkzuiSo/DFnAtrCcNWu3iCMVPvuOJ2u7/S3N10lsVoKbTJS7DMpsMhWJVyveoiFknwRNvFD962lTe094862ruHZV5Hcrqav9b+nVpLsJ83orRxPb5a5eK83dhudc5/e0LK/yGZLb8/5nTePjRciv8nQat3Ztk/AdY8BTUACQAA'))
assert hashlib.sha256(data).hexdigest()=='90545489bf7c5236a3b011789bea0cc2cb2a1b362b47aee09e4cfb3e243cf57e'
Path('unit.inc').write_bytes(data)
data=gzip.decompress(base64.b64decode('H4sIAAAAAAAC/7VYe2/iuBb/n0/h5UpVMoW0ncdqhrasKDAzVV9coNMdrVaRSQxkSGzWdoDubL/7PbbzhLQz7dVSqYBz3ud3HubgAI2JkE1Gw3vkzXFA0RJzHBFJuDhGlKwIRx6LlkFIfBRQyRBGPiYRo4hxOBASh/DIqf0noF4Y+wSd4HizZGtn3i6cTbAg796XzzxGBaEiFgcR4YuQlJ8uyL0bsPJZFFDCy0crHAY+lgGj6rxGwXSxxB5B32teiIVA52IxwPcslsrPgfJNoBZaxpMw8FC3q1xOTr/XzGmrhuBVwWfZwFlksdJzW7N81//VK3PNoV0WUOV9x/c5EaJPp4x7JCJUfibBbC7RKTo6rmK8JusX824xfnmT0787zDmE5KBlSP6KA078LSYgVq4n36z6xeWCzjbTD2823cn7D4sPv7655uv18KoXrzarTXdw1KvbJdE7RuxKxN8u3h5dvg3E+ve79eDNV2/xkQy+Dunm7vqi60svlfhQMzIh0R68+a0WyA/orCRP+S+LT/dQBKnazo0mWBFPMn4SUxHMKCAboM/baHIvich9CKbI+qVHPOaTM43f7px4C0sJbRhaG/3zj/nkiOBvAgD55RS9PspO/zj8U528fWdnQtVLzjlbG0N4TGUQEZdwzrhVP6ca0NpwSiQUo4IgwsbFYoAPDtAIwI5eHzaVKgT1guZYzBGmPiggnABYCBKKJpEiPB4sZQNxMgPbQDjQBBukat/J5GZ2n6IU3Y7xfqDJrcHt2UX/q9vp9Yb90ch2sLQOC3ZxImNOUZ9uh80ELM3nw3GttmLg6YjgEGpNJfIsZEDX1W97aKLeGshktZtiu9UyVu3lcLdrJrmawZlqbZDSUzTFoSDHhWcqPle61wwZU9WgVeUnliZLbOx24s2ArVutgAbSfC49z7ADXREB3oiqmKS41nPolwAebcuAMza9md4xvjACHNMhm+0ZUZ0FylnbMWB3n8FAy24k5tKzQIpGwVG7AGMFzv19o7eNjg7Vy34CWQMerDDgZKmsQYJg7s0R2XiE+OCDwFMi71EYRIEsomx/v2zxMjcXOhSjHskSCn+1s5ub0dj9eP77+HbYd8d9+DK6PR/3rUAsXC3JjZczjn3iKgSCc0MyU6mHah0BcJZ2KqNzO74xArqdUd/CnoxxaEQI1+DZ9YPpNPDiUN67AHrX2Jiioarv69GWFLjBFY5horHQ76l6OEWm2HvaID1UrAoxrdaz+6K9o5OS9f+l88edM9Fpwjns//f2fNgH0V9UfylqS7z/afrE8gqfQNJItxjw6hOR5vNHxqu0VQXkh8yp6ipLc+XQcDNhVaQuvHUuLQMGB3RlzQVaHb1cR9hMy4Yals8XAH1ijDmU9gj2EMA1iHl/+DI7OrB94RnIuAuoz9YN9KsSpCXpmCXLD4GQ/bH353bnnDAWQoUvYdQRP22kpfHICRaMFrvKUz1UO6Cef8l2rpFU2tVcLtBc3nQvLE+4eviW1xNpjMKeR5ZSy8/6vhYayHtLS2sktdpIndFbV8eTwQqmrDMOlqpNSh4T87+gpxzjK5hRnU+qgaQqTwsxqd/S9AvKN0mIi4Cu0kJ1dHJivHPGbKSDZtn21oKQCrATzd3P/e5FklvDC6kdkm9ANNTxVpYnkU+aZ5JTGNjIUtNknm936ecTtbrB1/19c1BMmsm7iVQ61DpCkGgSEm69ilwKDcaJSLSE4KeRtZ0uGCEJLIBm7mYFZDfbWlTu5/fS9vJIfh/DdzlzprRUCBLHmuhoS0gy/MYwvMCbisQ32+bhvqqsSl41OE0fuSYbqSZvuuRalUDaS1BWWYsF8x6yTztry09KKHS8FDhZ20tTrfoO+q3QTlt5Q8slabTk4vaQWvFaSQRWcgM7XLO9gsPy7qkwC4cOhYKLCawOh/Z2J4WnZlUcxJMLWCsLJVPqquqVtqDUf1OS9Xrap1KViW9tgPHbD/YWohIArzmDlf4UbaFPU1zFEgOcxxxTAcuAqlJvYr3SLIm3WzDyJo7yHh5sebMd53zytPKYl2UV1YCAK7woWjIkU8ubbKnfAYiW8WOAlIKa8OgmDFGdYL/pTZqF20BVGMUyDGR1GL2JqqjdWFqvNNMjgTQbeCdisFEiATclVZeF8CZQOkCvH81AQtI8NfyVdA40qBCu7u4EQ7g0XeOncrVlb9GVlyZLy3hmshKe5yXrb8KZic0zE5YxPon+ckwPXxTPbU0vjWkm55lxLfBVdZfiBMS+vmxVx3K3ZSfkP2dPSl15FyrfLB24y1zHYWg95lKuOUXLHNLSVFKe8K2X3XeqHWw2S0RmDP44BjnHMxOzxVsEvrqaTUB7vXJ4ludNsp/oXx8jTJttCI0HJZNtJukqqHfXCKDn6ubgnySdSVO1k8t5ChIK8V9KXjT+X1xjnhJgVa4wEGJtt7nyqxlrJjecm6OdyD0UrhD6ZpzutvVBZzRqqf0Qbvfmlh8RuIH4TfWDqW8Ei+P0Z6AJ9HEf83s1iQ+gDRzoxdIMX/XjkZkfhhiiHiQ/SemfQO40haHNr9+wzn7T64Gj8v2we4fXPwK4/eueZf8PM9kGXXIWAAA='))
assert hashlib.sha256(data).hexdigest()=='ddfa8cf38b35fa715f3458ef8f6a5c59c6243762e15c721271d1e397b2fdb111'
Path('blocks.inc').write_bytes(data)
data=gzip.decompress(base64.b64decode('H4sIAAAAAAAC/52Ru07EMBBF+3zFyI1jyVmh1VagFBQUK0QDC6JDk2SyO8JrR2M7308eiNd23MrSvT7zUkodTgTpJESAwyBhpA72T/cg5AgjwYjC6FO8gTN79kdoMrsuAgrBIDxioo1Sqni4PTzuX6GGsoBJpd5uN1c7bUF/pqZnaYy9cHPjuJ1NXVXksXFU9YQpC9WNC+17hc5Va21tfwB2/waYoig66tdJ3nqHx1jmJvuULWDumHxL5nqp0weBkSRy8BbOoSMLSx7YwzrxmpvFPVxioJ428otgvn/MEpo69St1MQR5WvsLukx3IkFK/ey/LvPnKtp8AP2cUY/BAQAA'))
assert hashlib.sha256(data).hexdigest()=='1a54f69e5a4475abce0d7080b3f41f5068a348c146022a7a058a822d1924fdcf'
Path('matrix.py').write_bytes(data)
PAYLOADS
cat > job.sh <<'JOB'
#!/usr/bin/env bash
set -euo pipefail
exec >build.log 2>&1
exec 9>/run/isk-v113-build.lock
flock -n 9 || { echo 'STOP: another ISK build is running'; exit 1; }
ROOT=$PWD
SWAP_CREATED=0
cleanup() {
 rc=$?; trap - EXIT
 for C in "$ROOT"/ubuntu-*; do
  [ -d "$C" ] || continue
  if [ -f "$C/work/rpcport" ]; then
   chroot "$C" /work/source/src/iskander-cli -regtest -datadir=/work/regtest -rpcport="$(cat "$C/work/rpcport")" stop >/dev/null 2>&1 || true
  fi
  if mountpoint -q "$C/proc"; then umount "$C/proc" || true; fi
 done
 if [ "$SWAP_CREATED" = 1 ]; then
  if swapoff "$ROOT/build.swap"; then rm -f "$ROOT/build.swap"; else echo "Temporary build swap remains active; do not delete it."; fi
 fi
 if [ "$rc" = 0 ]; then echo 'ALL THREE BUILDS AND CHECKS PASSED — BLOCK 125544 — NOT INSTALLED OR UPLOADED'; else echo "BUILD FAILED (exit $rc) — live nodes unchanged; send this log"; fi
 exit "$rc"
}
trap cleanup EXIT
if [ "$(awk '/SwapTotal/ {print $2}' /proc/meminfo)" -lt 4194304 ]; then
 fallocate -l 4G "$ROOT/build.swap"; chmod 600 "$ROOT/build.swap"; mkswap "$ROOT/build.swap"; swapon "$ROOT/build.swap"; SWAP_CREATED=1
fi
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l
apt-get -o DPkg::Lock::Timeout=1800 update
apt-get -o DPkg::Lock::Timeout=1800 install -y --no-install-recommends debootstrap ubuntu-keyring curl ca-certificates
curl --fail --location --retry 3 --proto '=https' --tlsv1.2 https://codeload.github.com/blockchainmint1/iskandercoin/tar.gz/91e9fe79d3f08faee992617398a8d8e9a711d62a -o source.tar.gz
echo 'a39a3987fd06e7c3c309503e08897e9aab1bba74823194a651d6af59620b9992  source.tar.gz' | sha256sum -c -
for VERSION in 22.04 24.04; do
 if [ "$VERSION" = 22.04 ]; then SUITE=jammy; else SUITE=noble; fi
 C="$ROOT/ubuntu-$VERSION"
 echo "=== Preparing isolated Ubuntu $VERSION ==="
 debootstrap --include=ca-certificates --arch=amd64 --variant=minbase --keyring=/usr/share/keyrings/ubuntu-archive-keyring.gpg "$SUITE" "$C" https://archive.ubuntu.com/ubuntu /usr/share/debootstrap/scripts/gutsy
 printf '#!/bin/sh\nexit 101\n' > "$C/usr/sbin/policy-rc.d"; chmod 755 "$C/usr/sbin/policy-rc.d"
 printf 'deb https://archive.ubuntu.com/ubuntu %s main universe\ndeb https://archive.ubuntu.com/ubuntu %s-updates main universe\ndeb https://security.ubuntu.com/ubuntu %s-security main universe\n' "$SUITE" "$SUITE" "$SUITE" > "$C/etc/apt/sources.list"
 mount -t proc proc "$C/proc"
 mkdir -p "$C/work"
 cp source.tar.gz upgrade.patch unit.inc blocks.inc matrix.py "$C/work/"
 cp inside.sh "$C/work/inside.sh"
 chroot "$C" /usr/bin/env DEBIAN_FRONTEND=noninteractive /bin/bash /work/inside.sh "$VERSION"
 mkdir -p "$ROOT/checked-archives"
 cp "$C"/work/output/* "$ROOT/checked-archives/"
 chmod 700 "$ROOT/checked-archives"; chmod 600 "$ROOT/checked-archives/"*
 umount "$C/proc"
 echo "=== Ubuntu $VERSION finished ==="
done
ls -lh "$ROOT/checked-archives"
echo 'PRIVATE-MINING zip must stay private. Public zips are checked candidates, not uploaded releases.'
JOB
cat > inside.sh <<'INSIDE'
#!/usr/bin/env bash
set -euo pipefail
. /etc/os-release
VERSION=$1
[ "$ID" = ubuntu ] && [ "$VERSION_ID" = "$VERSION" ] || { echo 'STOP: wrong isolated Ubuntu version'; exit 1; }
apt-get -o DPkg::Lock::Timeout=1800 update
apt-get -o DPkg::Lock::Timeout=1800 install -y --no-install-recommends build-essential libtool autotools-dev automake autoconf pkg-config bsdextrautils python3 ca-certificates patch libssl-dev libevent-dev libboost-system-dev libboost-filesystem-dev libboost-thread-dev libboost-test-dev libsqlite3-dev libzmq3-dev libfmt-dev libdb-dev libdb++-dev coreutils
cd /work
mkdir source; tar -xzf source.tar.gz --strip-components=1 -C source
cd source
patch --dry-run --batch -p1 < ../upgrade.patch; patch --batch -p1 < ../upgrade.patch
cp ../unit.inc src/test/isk_upgrade_tests.inc
cp ../blocks.inc src/test/isk_block_upgrade_tests.inc
python3 - <<'SETUP'
from pathlib import Path
s=Path('src/chainparams.cpp').read_text()
assert s.count('consensus.nLwmaHeight = 125544;')==1
assert s.count('consensus.nCoinbaseAddressV3Height = 125544;')==1
assert 'define(_CLIENT_VERSION_REVISION, 3)' in Path('configure.ac').read_text()
p=Path('src/test/pow_tests.cpp'); p.write_text(p.read_text()+'\n#include "isk_upgrade_tests.inc"\n')
p=Path('src/test/validation_block_tests.cpp'); p.write_text(p.read_text()+'\n#ifndef ENABLE_BLOCK_ALL_MINING\n#include "isk_block_upgrade_tests.inc"\n#endif\n')
p=Path('src/Makefile.test.include'); s=p.read_text()
old='test_test_iskander_LDFLAGS = $(RELDFLAGS) $(AM_LDFLAGS) $(LIBTOOL_APP_LDFLAGS) $(PTHREAD_FLAGS) -static'
assert s.count(old)==1; p.write_text(s.replace(old,old.removesuffix(' -static')))
SETUP
./autogen.sh
MODES=public
[ "$VERSION" != 22.04 ] || MODES='private public'
for MODE in $MODES; do
 echo "=== Building Ubuntu $VERSION $MODE at block 125544 ==="
 FLAGS=()
 mapfile -t FLAGS < <(python3 - "$VERSION" "$MODE" <<'MATRIX'
import importlib.util,sys
spec=importlib.util.spec_from_file_location('matrix','/work/matrix.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
for flag in m.build_flags(*sys.argv[1:]): print(flag)
MATRIX
)
 ./configure --without-gui --disable-gui-tests --disable-bench --enable-tests --with-incompatible-bdb --without-miniupnpc --enable-hardening CXXFLAGS='-O2 -g0' "${FLAGS[@]}"
 python3 - "$MODE" <<'FEATURE'
from pathlib import Path
import sys
s=Path('src/config/bitcoin-config.h').read_text()
assert ('#define ENABLE_BLOCK_ALL_MINING 1' in s)==(sys.argv[1]=='public'), 'Wrong mining build setting'
FEATURE
 make -j1
 src/iskanderd --version > ../version.txt; src/iskander-cli --version >> ../version.txt
 grep -Eq 'v1\.1\.3([. -]|$)' ../version.txt
 for BIN in iskanderd iskander-cli iskander-tx iskander-wallet; do
  [ -x "src/$BIN" ]; ldd "src/$BIN" > "../$BIN-$MODE-ldd.txt"
  if grep -q 'not found' "../$BIN-$MODE-ldd.txt"; then echo 'STOP: missing runtime libraries'; exit 1; fi
 done
 timeout 600 src/test/test_iskander --run_test=isk_upgrade_tests --log_level=message
 if [ "$MODE" = private ]; then timeout 600 src/test/test_iskander --run_test=isk_block_upgrade_tests --log_level=message; fi
 TESTDIR=$(mktemp -d /work/regtest-XXXXXXXX)
 RPCPORT=$(python3 - <<'PORT'
import socket
with socket.socket() as s:
 s.bind(('127.0.0.1',0)); print(s.getsockname()[1])
PORT
)
 # Keep a known path for emergency cleanup, no live configuration is mounted.
 ln -sfn "$TESTDIR" /work/regtest; echo "$RPCPORT" > /work/rpcport
 src/iskanderd -regtest -datadir="$TESTDIR" -listen=0 -connect=0 -discover=0 -dnsseed=0 -listenonion=0 -rpcbind=127.0.0.1 -rpcallowip=127.0.0.1 -rpcport="$RPCPORT" -daemon
 timeout 120 src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" -rpcwait getblockchaininfo > ../chain.json
 python3 - <<'CHAIN'
import json
x=json.load(open('../chain.json')); assert x['chain']=='regtest' and x['blocks']==0
CHAIN
 src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" getnetworkinfo >/dev/null
 src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" getmempoolinfo >/dev/null
 src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" help sendrawtransaction >/dev/null
 src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" help omni_getinfo >/dev/null
 for METHOD in getblocktemplate submitblock createauxblock submitauxblock generatetoaddress generatetodescriptor generateblock; do
  if [ "$MODE" = public ]; then
   if src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" "$METHOD" > ../rpc-result.txt 2>&1; then echo "STOP: public mining RPC succeeded: $METHOD"; exit 1; fi
   grep -q -- '-32601' ../rpc-result.txt || { cat ../rpc-result.txt; echo "STOP: mining RPC not locked: $METHOD"; exit 1; }
  else
   src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" help "$METHOD" > ../rpc-result.txt
   grep -q "$METHOD" ../rpc-result.txt || { echo 'STOP: private mining RPC missing'; exit 1; }
  fi
 done
 src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" stop
 for I in $(seq 1 30); do
  if ! src/iskander-cli -regtest -datadir="$TESTDIR" -rpcport="$RPCPORT" getblockchaininfo >/dev/null 2>&1; then break; fi
  sleep 1
 done
 rm -f /work/rpcport
 mkdir -p ../output
 python3 - "$VERSION" "$MODE" <<'PACKAGE'
import hashlib,json,sys,zipfile
from pathlib import Path
v,mode=sys.argv[1:]; prefix='isk-PRIVATE-MINING' if mode=='private' else 'isk'
name=prefix+'-amd-ubuntu'+v.split('.')[0]+'-v1.1.3.zip'
p=Path('../output')/name
binaries=('iskanderd','iskander-cli','iskander-tx','iskander-wallet')
data={b:Path('src',b).read_bytes() for b in binaries}
manifest={'ubuntu':v,'audience':mode,'activation':125544,'source':'91e9fe79d3f08faee992617398a8d8e9a711d62a','patch_sha256':hashlib.sha256(Path('../upgrade.patch').read_bytes()).hexdigest(),'binaries':{b:hashlib.sha256(d).hexdigest() for b,d in data.items()}}
with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED) as z:
 for b,d in data.items():
  i=zipfile.ZipInfo('archive/artifacts/usr/local/bin/'+b); i.external_attr=0o100755<<16; i.compress_type=zipfile.ZIP_DEFLATED; z.writestr(i,d)
 z.writestr('archive/BUILD-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(p) as z:
 assert z.testzip() is None
 for b,d in data.items(): assert z.read('archive/artifacts/usr/local/bin/'+b)==d
p.chmod(0o600)
sha=p.with_suffix('.zip.sha256'); sha.write_text(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+name+'\n'); sha.chmod(0o600)
print('VERIFIED ARCHIVE:',p)
PACKAGE
 echo "PASSED: Ubuntu $VERSION $MODE — version, activation tests, startup, libraries and mining RPC checks"
done
INSIDE
chmod 700 job.sh inside.sh
ln -sfn "$RUN" /root/isk-v113-three-latest
systemctl reset-failed isk-v113-three.service 2>/dev/null || true
systemd-run --unit=isk-v113-three --collect --working-directory="$RUN" --property=Nice=15 --property=IOSchedulingClass=idle --property=CPUQuota=100% --property=OOMScoreAdjust=800 /usr/bin/unshare --mount --propagation private /bin/bash "$RUN/job.sh"
echo 'Three-build job started; disconnecting will not stop it. Nothing installed on live nodes.'
echo 'Progress: tail -n 100 /root/isk-v113-three-latest/build.log'
ISK_THREE_START
