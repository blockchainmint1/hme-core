#!/usr/bin/env bash
set -Eeuo pipefail

ZCU_ROOT=/mnt/data/zcu-mainnet
RELEASE=https://github.com/blockchainmint1/hme-zcu-geth/releases/download/v1.10.26-zcu-review2/geth
RELEASE_SHA256=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
BOOTNODES='enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347,enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347,enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347,enode://f13c4ee48d08956c5efad61395774cce99cf15a5323d2524b415c3e5ef857c05eb3d0b0d6b62b97644982cf1a8d2961248eea826f87bc0499d7d871900c9ee1b@165.232.175.40:31347?discport=0'

[[ $EUID -eq 0 ]] || { echo 'Run as root: sudo bash bootstrap-zcu-node.sh' >&2; exit 1; }
[[ $(uname -m) == x86_64 ]] || { echo 'This reviewed release is for x86_64 only.' >&2; exit 1; }
[[ -r /etc/os-release ]] && . /etc/os-release
[[ ${ID:-} == ubuntu && ${VERSION_ID:-} == 24.04 ]] || { echo 'Use a fresh Ubuntu 24.04 server for this installer.' >&2; exit 1; }
[[ ! -d "$ZCU_ROOT/geth-datadir/geth/chaindata" ]] || { echo 'Refusing to initialize an existing ZCU chain database.' >&2; exit 1; }
command -v curl >/dev/null || { apt-get update -y; apt-get install -y --no-install-recommends curl ca-certificates; }

install -d -m 0755 "$ZCU_ROOT"/{bin,config,logs,geth-datadir}
curl -fL --retry 3 "$RELEASE" -o "$ZCU_ROOT/bin/geth.download"
printf '%s  %s\n' "$RELEASE_SHA256" "$ZCU_ROOT/bin/geth.download" | sha256sum -c -
install -m 0755 "$ZCU_ROOT/bin/geth.download" "$ZCU_ROOT/bin/geth"
rm -f "$ZCU_ROOT/bin/geth.download"
VERSION_OUTPUT=$("$ZCU_ROOT/bin/geth" version)
printf '%s\n' "$VERSION_OUTPUT"
grep -q 'Version: 1.10.26-zcu-review2' <<<"$VERSION_OUTPUT"
grep -q 'Git Commit: a73df0087d8175b743e42a71a3b95533cea1f7fc' <<<"$VERSION_OUTPUT"

id zcu >/dev/null 2>&1 || useradd --system --home-dir "$ZCU_ROOT" --shell /usr/sbin/nologin zcu

cat > "$ZCU_ROOT/config/genesis.json" <<'JSON'
{
  "config": {
    "chainId": 90031273,
    "homesteadBlock": 0,
    "eip150Block": 0,
    "eip155Block": 0,
    "eip158Block": 0,
    "byzantiumBlock": 0,
    "constantinopleBlock": 0,
    "petersburgBlock": 0,
    "istanbulBlock": 0,
    "berlinBlock": 0,
    "londonBlock": 0,
    "scrypt": {
      "requiredCoinbaseAddress": "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
      "requiredCoinbaseActivationHeight": 1
    }
  },
  "nonce": "0x0000000000000000",
  "timestamp": "0x0",
  "extraData": "0x5a4355204d61696e6e6574202d205a65726f204368696c6c20556e697473",
  "gasLimit": "0x1c9c380",
  "difficulty": "0x1",
  "mixHash": "0x0000000000000000000000000000000000000000000000000000000000000000",
  "coinbase": "0x0000000000000000000000000000000000000000",
  "alloc": {},
  "number": "0x0",
  "gasUsed": "0x0",
  "parentHash": "0x0000000000000000000000000000000000000000000000000000000000000000"
}
JSON

cat > "$ZCU_ROOT/config/static-nodes.json" <<'JSON'
[
  "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347",
  "enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347",
  "enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347",
  "enode://f13c4ee48d08956c5efad61395774cce99cf15a5323d2524b415c3e5ef857c05eb3d0b0d6b62b97644982cf1a8d2961248eea826f87bc0499d7d871900c9ee1b@165.232.175.40:31347?discport=0"
]
JSON

chown -R zcu:zcu "$ZCU_ROOT"
if [[ ! -f "$ZCU_ROOT/geth-datadir/geth/chaindata/CURRENT" ]]; then
  sudo -u zcu "$ZCU_ROOT/bin/geth" --datadir "$ZCU_ROOT/geth-datadir" init "$ZCU_ROOT/config/genesis.json"
fi
install -o zcu -g zcu -m 0644 "$ZCU_ROOT/config/static-nodes.json" "$ZCU_ROOT/geth-datadir/static-nodes.json"

EXTIP=$(curl -fsS --max-time 10 https://api.ipify.org)
[[ $EXTIP =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] || { echo 'Could not determine a valid public IPv4 address.' >&2; exit 1; }

cat > "$ZCU_ROOT/bin/start-mainnet-geth.sh" <<BASH
#!/usr/bin/env bash
set -u
exec $ZCU_ROOT/bin/geth \\
  --datadir $ZCU_ROOT/geth-datadir \\
  --networkid 90031273 \\
  --port 31347 \\
  --nat extip:$EXTIP \\
  --syncmode full \\
  --snapshot=false \\
  --bootnodes "$BOOTNODES" \\
  --authrpc.addr 127.0.0.1 \\
  --authrpc.port 8751 \\
  --http \\
  --http.addr 127.0.0.1 \\
  --http.port 8747 \\
  --http.api eth,net,web3,txpool,scrypt \\
  --ws \\
  --ws.addr 127.0.0.1 \\
  --ws.port 8748 \\
  --ws.api eth,net,web3,txpool,scrypt
BASH
chmod 0755 "$ZCU_ROOT/bin/start-mainnet-geth.sh"
chown zcu:zcu "$ZCU_ROOT/bin/start-mainnet-geth.sh"

cat > /etc/systemd/system/zcu-geth.service <<'UNIT'
[Unit]
Description=ZCU Mainnet Geth
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=zcu
Group=zcu
WorkingDirectory=/mnt/data/zcu-mainnet
Environment=HOME=/mnt/data/zcu-mainnet
ExecStart=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
Restart=on-failure
RestartSec=10
LimitNOFILE=1048576
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now zcu-geth
systemctl restart zcu-geth

if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then
  ufw allow from any to "$EXTIP" port 31347 proto tcp
  ufw allow from any to "$EXTIP" port 31347 proto udp
else
  echo 'UFW is not active; leaving it unchanged. Allow 31347 TCP/UDP in the cloud firewall.'
fi

for _ in $(seq 1 30); do
  systemctl is-active --quiet zcu-geth && break
  sleep 2
done
systemctl is-active zcu-geth
sudo -u zcu "$ZCU_ROOT/bin/geth" attach --exec 'eth.chainId()' "$ZCU_ROOT/geth-datadir/geth.ipc"
echo 'ZCU public node started without certificates. Historical sync may take time.'

# Acceptance test: require a peer, a newly advanced public head, and identical
# hashes at one common height on the fresh node and both public RPC services.
RPC1=https://rpc.zerochill.com
RPC2=https://node-zcu.honest.money
IPC=$ZCU_ROOT/geth-datadir/geth.ipc
GETH=$ZCU_ROOT/bin/geth
json_height() { python3 -c 'import json,sys; print(int(json.load(sys.stdin)["result"],16))'; }
json_hash() { python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["hash"])'; }
public_height() { curl -fsS --max-time 15 -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' "$1" | json_height; }
public_hash() { local hex; printf -v hex '0x%x' "$2"; curl -fsS --max-time 15 -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$hex\",false]}" "$1" | json_hash; }
START_HEAD=$(public_height "$RPC1")
echo "Outside sync acceptance started at public block $START_HEAD"
for attempt in $(seq 1 90); do
  PEERS=$(sudo -u zcu "$GETH" attach --exec 'admin.peers.length' "$IPC" 2>/dev/null || echo 0)
  LOCAL=$(sudo -u zcu "$GETH" attach --exec 'eth.blockNumber' "$IPC" 2>/dev/null || echo 0)
  HEAD1=$(public_height "$RPC1" 2>/dev/null || echo 0)
  HEAD2=$(public_height "$RPC2" 2>/dev/null || echo 0)
  echo "$(date -u) peers=$PEERS local=$LOCAL rpc1=$HEAD1 rpc2=$HEAD2"
  if [[ $PEERS =~ ^[1-9][0-9]*$ && $HEAD1 -gt $START_HEAD && $HEAD2 -ge $HEAD1 && $LOCAL -ge $HEAD1 ]]; then
    COMMON=$HEAD1
    LH=$(sudo -u zcu "$GETH" attach --exec "eth.getBlock($COMMON).hash" "$IPC" | tr -d '"')
    H1=$(public_hash "$RPC1" "$COMMON")
    H2=$(public_hash "$RPC2" "$COMMON")
    echo "common=$COMMON local=$LH rpc1=$H1 rpc2=$H2"
    [[ "$LH" == "$H1" && "$LH" == "$H2" ]] || { echo 'FAIL: common-height hash mismatch'; exit 1; }
    echo 'OUTSIDE SYNC PASS — fresh certificate-free node reached and matched the public tip'
    exit 0
  fi
  sleep 20
done
echo 'FAIL: fresh node did not reach a newly advanced matching public tip within 30 minutes' >&2
exit 1
