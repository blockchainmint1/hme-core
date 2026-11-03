#!/usr/bin/env bash
# Settings-preserving upgrade for the inspected ISK mempool API host only.
set -euo pipefail
umask 077
die(){ echo "STOP: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die 'Run with sudo.'
. /etc/os-release
[ "$ID" = ubuntu ] && [ "$VERSION_ID" = 24.04 ] || die 'Requires Ubuntu 24.04.'
[ "$(uname -m)" = x86_64 ] || die 'Requires x86_64.'
CONF=/var/lib/iskandercoin/iskandercoin.conf
DATA=/var/lib/iskandercoin
DAEMON=/usr/local/bin/iskandercoind
CLI=/usr/local/bin/iskandercoin-cli
SERVICE=iskandercoind
for p in "$CONF" "$DAEMON" "$CLI"; do [ -f "$p" ] || die "Missing expected file: $p"; done
systemctl is-active --quiet "$SERVICE" || die 'ISK service is not running.'
rpc(){ "$CLI" -conf="$CONF" -datadir="$DATA" "$@"; }
BEFORE=$(rpc getblockchaininfo)
HEIGHT=$(printf '%s' "$BEFORE" | python3 -c 'import sys,json; print(json.load(sys.stdin)["blocks"])')
WORK=$(mktemp -d /root/isk-mempool-upgrade-XXXXXX)
BACKUP="/root/isk-mempool-backup-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 700 "$BACKUP"
trap 'rm -rf "$WORK"' EXIT
echo 'Downloading verified public Ubuntu 24.04 v1.1.3; Docker services will not be restarted.'
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates jq cron libboost-filesystem1.83.0 libboost-system1.83.0 libboost-thread1.83.0 libevent-2.1-7t64 libevent-pthreads-2.1-7t64 libssl3t64 libzmq5 libfmt9 libsqlite3-0 libdb5.3++ libminiupnpc17 >/dev/null
curl --fail --location --retry 3 --proto '=https' --proto-redir '=https' --tlsv1.2 --max-time 300 -o "$WORK/release.zip" 'https://github.com/blockchainmint1/iskandercoin/releases/download/v1.1.3/isk-amd-ubuntu24-v1.1.3.zip'
printf '2577e75ce063c297f4a09a830e0638deaae7654801f4b7b7fc2851ab213bf9ee  %s\n' "$WORK/release.zip" | sha256sum -c -
python3 - "$WORK" <<'VERIFY'
import hashlib,json,pathlib,sys,zipfile
w=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(w/'release.zip') as z:
    m=json.loads(z.read('archive/BUILD-MANIFEST.json'))
    if (m.get('audience'),m.get('ubuntu'),m.get('activation')) != ('public','24.04',125544):
        raise SystemExit('STOP: incorrect release variant or activation.')
    for name in ('iskanderd','iskander-cli','iskander-tx','iskander-wallet'):
        data=z.read('archive/artifacts/usr/local/bin/'+name)
        if hashlib.sha256(data).hexdigest()!=m['binaries'][name]:
            raise SystemExit('STOP: binary checksum mismatch.')
        (w/name).write_bytes(data)
        (w/name).chmod(0o755)
VERIFY
MISSING=$(ldd "$WORK/iskanderd" "$WORK/iskander-cli" 2>&1 | grep 'not found' || true)
[ -z "$MISSING" ] || die "Missing libraries: $MISSING"
cp -p "$DAEMON" "$BACKUP/iskandercoind"
cp -p "$CLI" "$BACKUP/iskandercoin-cli"
cp -p "$CONF" "$BACKUP/iskandercoin.conf"
systemctl cat "$SERVICE" > "$BACKUP/service-before.txt"
docker ps --format '{{.Names}} {{.ID}}' | sort > "$BACKUP/docker-before.txt"
mkdir -p /etc/systemd/system/iskandercoind.service.d
DROPIN=/etc/systemd/system/iskandercoind.service.d/hme-upgrade-stop.conf
[ ! -e "$DROPIN" ] || cp -p "$DROPIN" "$BACKUP/dropin-before.conf"
printf '[Service]\nTimeoutStopSec=600\n' > "$DROPIN"
systemctl daemon-reload
CHANGED=0
recover(){
  trap - ERR
  set +e
  if [ "$CHANGED" = 1 ]; then
    echo 'Upgrade check failed; restoring the previous binaries.'
    systemctl stop "$SERVICE"
    if pgrep -x iskandercoind >/dev/null || pgrep -x iskanderd >/dev/null; then
      echo "STOP: daemon still running; backup retained at $BACKUP. No further changes made."
      exit 1
    fi
    install -m 0755 "$BACKUP/iskandercoind" "$DAEMON.restore"
    mv -f "$DAEMON.restore" "$DAEMON"
    install -m 0755 "$BACKUP/iskandercoin-cli" "$CLI.restore"
    mv -f "$CLI.restore" "$CLI"
  fi
  systemctl start "$SERVICE"
  echo "STOP: upgrade not confirmed. Backup: $BACKUP"
  exit 1
}
trap recover ERR
echo 'Stopping only the ISK daemon cleanly; API/indexer containers stay running.'
systemctl stop "$SERVICE"
if pgrep -x iskandercoind >/dev/null || pgrep -x iskanderd >/dev/null; then
  echo 'STOP: old daemon did not exit safely.'
  recover
fi
CHANGED=1
install -m 0755 "$WORK/iskanderd" "$DAEMON.new"
mv -f "$DAEMON.new" "$DAEMON"
install -m 0755 "$WORK/iskander-cli" "$CLI.new"
mv -f "$CLI.new" "$CLI"
systemctl start "$SERVICE"
READY=0
for i in $(seq 1 60); do
  if rpc getblockchaininfo > "$WORK/after.json" 2>/dev/null; then READY=1; break; fi
  sleep 5
done
[ "$READY" = 1 ]
rpc getnetworkinfo > "$WORK/network.json"
python3 - "$WORK" "$HEIGHT" <<'CHECK'
import json,pathlib,sys
w=pathlib.Path(sys.argv[1]); b=json.loads((w/'after.json').read_text()); n=json.loads((w/'network.json').read_text())
if n.get('version') != 1010300 or b.get('chain') != 'main' or b['blocks'] < int(sys.argv[2]):
    raise SystemExit('STOP: version or chain-height check failed.')
print('Version:',n['subversion'])
print('Blocks:',b['blocks'],'Headers:',b['headers'],'Peers:',n['connections'])
print('Warnings:', b.get('warnings') or n.get('warnings') or 'none')
CHECK
trap - ERR
docker ps --format '{{.Names}} {{.ID}}' | sort > "$BACKUP/docker-after.txt"
if ! cmp -s "$BACKUP/docker-before.txt" "$BACKUP/docker-after.txt"; then
  echo 'STOP: ISK upgrade passed, but container state changed; send output before continuing.'
  diff -u "$BACKUP/docker-before.txt" "$BACKUP/docker-after.txt" || true
  exit 1
fi
echo "MEMPOOL ISK UPGRADE PASSED. Settings/data preserved. Backup: $BACKUP"
echo 'Now setting up authenticated 15-minute reports; ISK will not restart again.'
python3 <<'REPORT'
import getpass,json,os,pathlib,subprocess,tempfile,urllib.request,urllib.error
base='https://core.honest.money'
key='isk-mempool-api'
with open('/dev/tty','w') as tty:
    token=getpass.getpass('Paste the MEMPOOL reporting key (hidden), then Enter: ',stream=tty).strip()
if not 32 <= len(token) <= 256:
    raise SystemExit('STOP: invalid key; upgrade remains complete, reporting not installed.')
request=urllib.request.Request(base+'/api/public/hooks/node-enroll',
    data=json.dumps({'node_key':key,'asset':'ISK','token':token}).encode(),
    headers={'Content-Type':'application/json','User-Agent':'HME-Node-Enrollment/1.0'},method='POST')
try:
    with urllib.request.urlopen(request,timeout=30) as response:
        if json.loads(response.read()).get('ok') is not True:
            raise SystemExit('STOP: enrollment not confirmed; upgrade remains complete.')
except urllib.error.HTTPError as err:
    raise SystemExit('STOP: enrollment HTTP %d; check publishing and the MEMPOOL key. Upgrade remains complete.' % err.code)
except urllib.error.URLError:
    raise SystemExit('STOP: enrollment unavailable; upgrade remains complete.')
os.umask(0o077)
tokenfile=pathlib.Path('/etc/hme-node-report.token')
fd=os.open(str(tokenfile),os.O_WRONLY|os.O_CREAT|os.O_TRUNC|os.O_NOFOLLOW,0o600)
with os.fdopen(fd,'w') as f:
    os.fchmod(f.fileno(),0o600); os.fchown(f.fileno(),0,0); f.write(token+'\n')
del token
with tempfile.TemporaryDirectory(prefix='hme-isk-mempool-') as work:
    agent=pathlib.Path(work)/'node-agent.sh'
    subprocess.run(['curl','--fail','--silent','--show-error','--location','--retry','3','--proto','=https','--proto-redir','=https','--tlsv1.2','--max-time','120','-o',str(agent),base+'/install/node-agent.sh'],check=True)
    subprocess.run(['bash','-n',str(agent)],check=True)
    env=dict(os.environ,ASSET='ISK',NODE_NAME=key,NODE_KEY=key,NODE_REPORT_TOKEN_FILE=str(tokenfile),
        NODE_CONF='/var/lib/iskandercoin/iskandercoin.conf',NODE_DATADIR='/var/lib/iskandercoin',
        NODE_CLI='/usr/local/bin/iskandercoin-cli',NODE_DAEMON='/usr/local/bin/iskandercoind',NODE_SERVICE='iskandercoind')
    subprocess.run(['bash',str(agent),'install'],env=env,check=True)
REPORT