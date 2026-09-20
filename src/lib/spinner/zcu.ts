// Canonical Zero Chill Units (ZCU) mainnet facts, recovered from a live
// production node (10.7.3.195) on 2026-08-26.
//
// ZCU is NOT a Bitcoin-style chain like TXC/ISK — it is a go-ethereum fork
// (v1.10.26-stable, corrected source commit a877cbb) with Scrypt PoW + AuxPoW merged mining
// and a node-auth certificate layer (--zcu.rootkey / --zcu.authkey).

export const ZCU = {
  networkName: "Zero Chill Units Mainnet",
  symbol: "ZCU",
  chainId: 90031273,
  networkId: 90031273,
  genesisHash: "0x5955f084185288486e2917322958294b47e4a94156f4d02bbb918dfdadcd515a",
  gethVersion: "1.10.26-stable",
  gethCommit: "a877cbb27062ff7f42f8336075a911d1dc18ed4b",
  goVersion: "go1.21.13",
  sourceRepo: "https://github.com/blockchainmint1/zcu-geth",
  mirrorRepo: "https://github.com/blockchainmint1/hme-zcu-geth",
  publicRpc: "https://node-zcu.honest.money",
  explorer: "https://scan.zerochill.com",
  p2pPort: 31347,
  httpPort: 8747,
  wsPort: 8748,
  authRpcPort: 8751,
  root: "/mnt/data/zcu-mainnet",
  user: "zcu",
  service: "zcu-geth",
  requiredCoinbase: "0xe3Aa1b921b0865E4092EB2CE2672Fcac3990Bdfe",
  peers: [
    { name: "node1", public: "34.203.169.66", private: "10.7.3.195" },
    { name: "node2", public: "34.204.141.211", private: "10.7.16.154" },
    { name: "node3", public: "52.54.211.140", private: "10.7.36.88" },
  ],
  enodes: {
    node2:
      "enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b",
    node3:
      "enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e",
    node1:
      "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1",
  },
} as const;

export const GENESIS_JSON = `{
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
}`;

export const STATIC_NODES_JSON = `[
  "${ZCU.enodes.node1}@34.203.169.66:31347",
  "${ZCU.enodes.node2}@34.204.141.211:31347",
  "${ZCU.enodes.node3}@52.54.211.140:31347"
]`;

export const BUILD_SH = `#!/usr/bin/env bash
# Build zcu-geth from source on Ubuntu 22.04 / 24.04 (amd64)
# Produces /mnt/data/zcu-mainnet/bin/geth
set -Eeuo pipefail

ZCU_ROOT=/mnt/data/zcu-mainnet
GO_VERSION=1.21.13
REPO=https://github.com/blockchainmint1/zcu-geth.git
COMMIT=${ZCU.gethCommit}

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo bash build-zcu-geth.sh)" >&2; exit 1; }

apt-get update -y
apt-get install -y --no-install-recommends git build-essential curl ca-certificates jq

# --- Go toolchain (Ubuntu's golang is too old for a reproducible build) ---
if ! /usr/local/go/bin/go version 2>/dev/null | grep -q "go\${GO_VERSION}"; then
  curl -fsSL "https://go.dev/dl/go\${GO_VERSION}.linux-amd64.tar.gz" -o /tmp/go.tgz
  rm -rf /usr/local/go
  tar -C /usr/local -xzf /tmp/go.tgz
fi
export PATH=/usr/local/go/bin:$PATH
go version

# --- Source ---------------------------------------------------------------
mkdir -p "$ZCU_ROOT/source" "$ZCU_ROOT/bin"
cd "$ZCU_ROOT/source"
if [[ ! -d zcu-geth/.git ]]; then
  git clone "$REPO" zcu-geth
fi
cd zcu-geth
git remote set-url origin "$REPO"
git fetch --force origin "$COMMIT"
git checkout --detach --force FETCH_HEAD
[[ "$(git rev-parse HEAD)" == "$COMMIT" ]] || { echo "Expected commit $COMMIT but checked out $(git rev-parse HEAD)" >&2; exit 1; }

# --- Build ----------------------------------------------------------------
# 2 vCPU boxes need a swapfile or the Go linker gets OOM-killed.
MEM_GB=$(awk '/MemTotal/ {printf "%d", $2/1048576}' /proc/meminfo)
if (( MEM_GB < 8 )) && ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
fi

make geth
install -m 0755 build/bin/geth "$ZCU_ROOT/bin/geth"
"$ZCU_ROOT/bin/geth" version

echo "Built geth -> $ZCU_ROOT/bin/geth"`;

export const START_SH = `#!/usr/bin/env bash
set -u
cd /mnt/data/zcu-mainnet

# Replace EXTIP with this box's reachable IP (public IP, or the VPC private
# IP if all peers live in the same subnet).
EXTIP=10.7.3.195

exec /mnt/data/zcu-mainnet/bin/geth \\
  --datadir /mnt/data/zcu-mainnet/geth-datadir \\
  --networkid 90031273 \\
  --port 31347 \\
  --nat extip:$EXTIP \\
  --syncmode full \\
  --snapshot=false \\
  --nodiscover \\
  --bootnodes "${ZCU.enodes.node2}@10.7.16.154:31347,${ZCU.enodes.node3}@10.7.36.88:31347" \\
  --authrpc.addr 127.0.0.1 \\
  --authrpc.port 8751 \\
  --http \\
  --http.addr 127.0.0.1 \\
  --http.port 8747 \\
   --http.api eth,net,web3,debug,txpool,admin,scrypt \\
   --http.vhosts "localhost,127.0.0.1,node-zcu.honest.money" \\
   --http.corsdomain "*" \\
   --ws \\
   --ws.addr 127.0.0.1 \\
   --ws.port 8748 \\
   --ws.api eth,net,web3,debug,txpool,admin,scrypt \\
   --ws.origins "*" \\
   --zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem \\
   --zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem`;

export const SYSTEMD_UNIT = `[Unit]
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
WantedBy=multi-user.target`;

export const INIT_SH = `# Create the service user + directory layout
sudo useradd --system --home-dir /mnt/data/zcu-mainnet --shell /usr/sbin/nologin zcu || true
sudo mkdir -p /mnt/data/zcu-mainnet/{bin,config,keys,logs,geth-datadir}
sudo chown -R zcu:zcu /mnt/data/zcu-mainnet
sudo chmod 0750 /mnt/data/zcu-mainnet/keys

# Write config/genesis.json and config/static-nodes.json (see above), then:
sudo -u zcu /mnt/data/zcu-mainnet/bin/geth \\
  --datadir /mnt/data/zcu-mainnet/geth-datadir \\
  init /mnt/data/zcu-mainnet/config/genesis.json

sudo cp /mnt/data/zcu-mainnet/config/static-nodes.json \\
  /mnt/data/zcu-mainnet/geth-datadir/static-nodes.json
sudo chown zcu:zcu /mnt/data/zcu-mainnet/geth-datadir/static-nodes.json

# Install + start the service
sudo install -m 0755 -o zcu -g zcu start-mainnet-geth.sh /mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
sudo cp zcu-geth.service /etc/systemd/system/zcu-geth.service
sudo systemctl daemon-reload
sudo systemctl enable --now zcu-geth
sudo systemctl status zcu-geth --no-pager`;

export const VERIFY_SH = `# Block height
curl -s -X POST -H 'content-type: application/json' \\
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' \\
  http://127.0.0.1:8747

# Node identity, chain id, genesis hash, enode URL
curl -s -X POST -H 'content-type: application/json' \\
  --data '{"jsonrpc":"2.0","id":1,"method":"admin_nodeInfo","params":[]}' \\
  http://127.0.0.1:8747 | jq

# Connected peers
curl -s -X POST -H 'content-type: application/json' \\
  --data '{"jsonrpc":"2.0","id":1,"method":"admin_peers","params":[]}' \\
  http://127.0.0.1:8747 | jq '.result[].enode'

# Service logs
sudo journalctl -u zcu-geth -n 100 --no-pager`;

export const CADDY = `# /etc/caddy/Caddyfile — TLS in front of the ZCU RPC.
# geth stays bound to 127.0.0.1; Caddy is the only public listener.
# NOTE: MetaMask and most wallets cannot use HTTP Basic Auth in the RPC URL,
# so authentication is handled by geth's --http.vhosts / --http.corsdomain instead.
{
    email admin@zerochill.com
}

node-zcu.honest.money {
    encode zstd gzip
    reverse_proxy 127.0.0.1:8747
}`;

export const METAMASK = `Add Zero Chill Units as a custom network in MetaMask:

1. Open MetaMask → click the network dropdown (top center) → "Add network" → "Add a network manually".
2. Enter these values exactly:

   Network name:        Zero Chill Units Mainnet
   New RPC URL:         https://node-zcu.honest.money
   Chain ID:            90031273
   Currency symbol:     ZCU
   Block explorer URL:  https://scan.zerochill.com

3. Tap Save. MetaMask will fetch the chain ID from the RPC; if it says "Could not fetch chain ID", double-check the URL and your internet connection.

Notes:
- Do not put a username/password in the RPC URL — MetaMask strips/rejects embedded credentials.
- For Rabby, Rainbow, or other EVM wallets, the same five values above work identically.`;

// Verified against p2p/zcu_auth.go in the zcu-geth source: peer certificates
// are validated with a single root.CheckSignature() call — no CN/SAN, IP,
// expiry or enode binding is checked. Any certificate signed by the network
// root key is accepted from any host, so an existing node_cert.pem can be
// reused verbatim on a new node.
export const COPY_KEYS_SH = `# On the EXISTING node — package the auth keys
sudo tar -C /mnt/data/zcu-mainnet -czf /tmp/zcu-keys.tgz keys
sudo chown "$USER" /tmp/zcu-keys.tgz

# On your workstation — pull them down, then push to the new box
scp ubuntu@34.203.169.66:/tmp/zcu-keys.tgz .
scp zcu-keys.tgz root@NEW_DROPLET_IP:/tmp/zcu-keys.tgz

# On the NEW node — install them
sudo tar -C /mnt/data/zcu-mainnet -xzf /tmp/zcu-keys.tgz
sudo chown -R zcu:zcu /mnt/data/zcu-mainnet/keys
sudo chmod 0750 /mnt/data/zcu-mainnet/keys
sudo chmod 0640 /mnt/data/zcu-mainnet/keys/*.pem
shred -u /tmp/zcu-keys.tgz`;

export const DO_FIREWALL_SH = `# DigitalOcean droplet: only P2P is public, RPC stays on loopback + Caddy
sudo ufw allow OpenSSH
sudo ufw allow 31347/tcp
sudo ufw allow 31347/udp
sudo ufw allow 80,443/tcp
sudo ufw --force enable
sudo ufw status verbose

# The launch script must advertise the droplet's PUBLIC IP:
#   EXTIP=$(curl -s https://api.ipify.org)
# and use the PUBLIC peer addresses (34.203.169.66 / 34.204.141.211 /
# 52.54.211.140) because a DO box is outside the operators' AWS VPC.`;

// Public-IP variant of the launch script for a box outside the operators'
// AWS VPC (e.g. a DigitalOcean droplet): auto-detects EXTIP and dials the
// peers' PUBLIC addresses instead of the 10.7.x.x private ones.
export const DO_START_SH = `#!/usr/bin/env bash
set -u
cd /mnt/data/zcu-mainnet

# Outside the operators' VPC: advertise this droplet's public IP.
EXTIP=$(curl -fsS https://api.ipify.org)

exec /mnt/data/zcu-mainnet/bin/geth \\
  --datadir /mnt/data/zcu-mainnet/geth-datadir \\
  --networkid 90031273 \\
  --port 31347 \\
  --nat extip:$EXTIP \\
  --syncmode full \\
  --snapshot=false \\
  --nodiscover \\
  --bootnodes "${ZCU.enodes.node1}@34.203.169.66:31347,${ZCU.enodes.node2}@34.204.141.211:31347,${ZCU.enodes.node3}@52.54.211.140:31347" \\
  --authrpc.addr 127.0.0.1 \\
  --authrpc.port 8751 \\
  --http \\
  --http.addr 127.0.0.1 \\
  --http.port 8747 \\
  --http.api eth,net,web3,debug,txpool,admin,scrypt \\
  --http.vhosts "localhost,127.0.0.1,node-zcu.honest.money" \\
  --http.corsdomain "*" \\
  --ws \\
  --ws.addr 127.0.0.1 \\
  --ws.port 8748 \\
  --ws.api eth,net,web3,debug,txpool,admin,scrypt \\
  --ws.origins "*" \\
  --zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem \\
  --zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem`;

// End-to-end droplet provisioning, in paste order. Ubuntu 24.04 x64,
// 4 GB RAM / 2 vCPU minimum, with a Volume mounted at /mnt/data.
export const DO_PROVISION_SH = `# 0) Storage: DO droplets have no /mnt/data by default.
#    Either attach a Volume and mount it there, or use the root disk:
sudo mkdir -p /mnt/data
df -h /mnt/data

# 1) Base packages
sudo apt-get update -y
sudo apt-get install -y --no-install-recommends git build-essential curl ca-certificates jq ufw

# 2) Firewall — only P2P and HTTP/S are public, RPC stays on loopback
sudo ufw allow OpenSSH
sudo ufw allow 31347/tcp
sudo ufw allow 31347/udp
sudo ufw allow 80,443/tcp
sudo ufw --force enable

# 3) One-paste bootstrap (creates build script, genesis, keys, unit, and starts service)
#    Get it from the Spinner at node-spinner.lovable.app or paste the full bootstrap-zcu-node.sh block here:
sudo bash bootstrap-zcu-node.sh

# 4) Watch it find peers (needs at least 1 to sync)
sudo journalctl -u zcu-geth -f --no-pager`;

// The node certificate is PUBLIC material: it contains only the node's public
// key, signed by the network root. p2p/zcu_auth.go verifies it with a single
// root.CheckSignature() call — no private key is ever presented, and no CN /
// SAN / IP / expiry binding is checked. Since the network is open to anyone,
// publishing it here is equivalent to publishing the bootnode list.
export const NODE_CERT_PEM = `-----BEGIN CERTIFICATE-----
MIIGVDCCBDygAwIBAgIUFow3wvQ7X8DLvdmkmFHOooOgVwIwDQYJKoZIhvcNAQEL
BQAwgZQxCzAJBgNVBAYTAlVTMQwwCgYDVQQIDANaQ1UxDDAKBgNVBAcMA1pDVTEZ
MBcGA1UECgwQWmVybyBDaGlsbCBVbml0czEZMBcGA1UECwwQWkNVIE1haW5uZXQg
Um9vdDEzMDEGA1UEAwwqWkNVIE1haW5uZXQgTm9kZSBBdXRoIFJvb3QgMjAyNjA2
MDEtMjMwOTQyMB4XDTI2MDYwMTIzMDk0M1oXDTM2MDUyOTIzMDk0M1owgY8xCzAJ
BgNVBAYTAlVTMQwwCgYDVQQIDANaQ1UxDDAKBgNVBAcMA1pDVTEZMBcGA1UECgwQ
WmVybyBDaGlsbCBVbml0czEZMBcGA1UECwwQWkNVIE1haW5uZXQgTm9kZTEuMCwG
A1UEAwwlemN1LW1haW5uZXQtbm9kZTEtbm9kZTEuemVyb2NoaWxsLmNvbTCCAiIw
DQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBALHNSRaEixaVap41MI5IaNuKr15z
XvLQGgE0RD7pL+tNa0tW4spMfpeRTuwlYbKRLvOiXxXXZrSUuAE54JucV+T6GR1N
e62dHVW/I6ZYYNifm/1v3iJayI0LIGor9x0gcVfjbhLQyNtoHiZTzpb9U6oGCYgP
G1HaaKS4tocI5gG8W8VvocmTKXP6kCIOiWCEj5AKXgUjuQrPe/dB3sNSS8XPZtDM
aUOVixDI9Y1qgMc15orPbEijC4PdwGg2UH+crIitQN14D8vnbI0IOqXXgzpPmDJZ
loebpMXNdDYP6MwWGxviEE1Q5SuVI0QzJ0S4m4OxnAbMF5PcDhOZhT9sa7jJROID
bYpVFUOuJZ9gSfjvl0VIkP6sjm/Ta0DNgA8UyJUPv1ORJeUNMlKb6y6ByG4QB+hj
890xplgqQOOijtDISRwTsC2wacuQqYUO2d853MgZ4ps2N++zqAAXwy4aJoexFqTM
AAUjT0nbwNF37Y2ySUyMvoI2aJ/R2Zk63gZVqOPq0w86YsIpEot5vOo6GXq5VoE6
1S/p00eYx+ebCtsnwD++VQwXE61jETo/7f6gvINmOtas1WEPPGF4AytigFkjnuNA
9Ag5bnhvfvpZo2fax3F6tP+K9ItvEBBNbR/AbMktEtv3q51Vk7e1Kq7fDgR7HWT4
pCPA+k6ir2WwuJOdAgMBAAGjgaAwgZ0wCQYDVR0TBAIwADALBgNVHQ8EBAMCB4Aw
HQYDVR0lBBYwFAYIKwYBBQUHAwIGCCsGAQUFBwMBMCQGA1UdEQQdMBuCE25vZGUx
Lnplcm9jaGlsbC5jb22HBAoHA8MwHQYDVR0OBBYEFHeFH8hCXLthjStOfBSdiXrO
gAsaMB8GA1UdIwQYMBaAFD0m5Xh7jtfn9rP88P3+Ipx/qUhbMA0GCSqGSIb3DQEB
CwUAA4ICAQB1lZYG2G/Z9HMh2yo0bQyB1egxoNORftDyrpdkgCRjxu44fQDtgrxZ
4TlVtnwEV0SMijpV0sqtN6xlDBuu/IzSbrxpYprIXIubAOPrd4RvtpbBZDc4L+O5
Q5C9sbiMAzu2cmym/b9ZsP6LDETWJFUdbOySgLRPdiMHllUYq0bItA6R8aQkhVph
c2JxK2rTDtnNnzlRlCFM9+9zK6COaeaoAhEhxtS9TsPwNkboGVt40AHvRo28QLUD
vXp/f1tx7DB3V4zPOtB5GGHE+fuJLFpqyw2MNA1GDO1TqxduNLqzh2m2/n4Z92da
+L3D4XkVv5RXNrDiNHFXbFwmzSsPZTCJ9OQ6hardUrVmcKcq5Sw7bBrr0bp8ft0y
hH4g390iOThatUfMJYgIcXpx48ZQIWCmU/PTJf7UjzMq8izuk3ZlaR2ikMLGbbAb
JMlDIpfbESRpk5rXiYFQKKe9/Y8Av2sFfZljTFdNFqu+wI14eGDDYn0ZklyDj/r4
6hw91L2K6VIm7SMgLc/+wh3NX7I9lHgjLV017fAs3QLfrNWbKRW/N7iD0FuZYNqN
4R8KLTlkVoGPeGo9qncO3yi7uf+pgxIhu0sdfxqbzuDFOqMwsiKGx1119VGfz3I7
6fb5rKKjLphJJOv+HEbtiF4FsRwvTxt5aA3cY8hSsiLorDGPBDkG0Q==
-----END CERTIFICATE-----`;

// The root public key is also public material: it is what every node uses to
// verify peer certificates. Publishing it lets a fresh box join the network
// without copying any files from an existing node.
export const ROOT_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEA9A2gbNdmfFP9q+z3dE2Y
FZpuDb4qkGJlTGeqUgjOntwM8Z4xDfk55qhx/ym/zKwKtg+8bPZ5EJu9zvyOLlzL
EK7ezXPvPY+LXdFwVdD8OSKf1nF9VtJnSoGDjdObvgyRZXLcqZO9p/3dAEpvVp9x
1zsxhovA+PENBjdqI9b9Ovx/0MC/03JgdZ+JUSSXv/mDCjdaYALC8VtEB55Ys8nb
Gfb51AbxjLg1/2gKBf4oNMJCksd1TJWt+InQ0V5p4h07aD57NZs8i4ysbLI17TM0
PD32yRBiwLbque65THf2TC2RHMhY5GPtnyUnJhRPN8RJ7r2T45b1gOnmvYRUJ09h
5esOyq7B7NR+uOxUFXJO9fQDSkBbk5iyd7KvIF/HU5TE+e1Qjt9Q56XrMgFdL/Ib
Hrw9ada0SZ4aNgVjZlmXbN7WbdYjYtNMLHK083LoVtYpMEXPFoANCJZIz5ZFqqtX
5NTh0vn0kfFgbbWniZHkQbLUUJB3AOoCmF+QU4NGAnSRwzrc0vKFmicUQLSemfMy
eVrTUHUuBV7p3DSrEp0Wm99kXoZ4Fc8oKz8VKga/larsvSjoT8ObSJ5yaTNfxyyE
pyhZnLRB6whoNzgfkuMyzmedDV/bMdIjqm0WuYohI9FLXUhH8ZZob+t2y4WH/Yq7
gsUu+mkCcXWf3lxFL2x8WAMCAwEAAQ==
-----END PUBLIC KEY-----`;

// Paste-once install of the published auth keys on a fresh box. After this,
// /mnt/data/zcu-mainnet/keys contains both the root public key and the node
// certificate, so the launch scripts above work without copying keys off AWS.
export const INSTALL_CERT_SH = `sudo mkdir -p /mnt/data/zcu-mainnet/keys
sudo tee /mnt/data/zcu-mainnet/keys/root_public_key.pem >/dev/null <<'PEM'
${ROOT_PUBLIC_KEY_PEM}
PEM
sudo tee /mnt/data/zcu-mainnet/keys/node_cert.pem >/dev/null <<'PEM'
${NODE_CERT_PEM}
PEM
sudo chown -R zcu:zcu /mnt/data/zcu-mainnet/keys
sudo chmod 0750 /mnt/data/zcu-mainnet/keys
sudo chmod 0644 /mnt/data/zcu-mainnet/keys/*.pem
sudo openssl x509 -in /mnt/data/zcu-mainnet/keys/node_cert.pem -noout -subject -issuer`;

// One-paste bootstrap for a fresh Ubuntu 24.04 x64 droplet. Creates all
// config files inline, builds geth, installs published auth keys, and starts
// the systemd service. 4 GB RAM / 2 vCPU minimum; a 4 GB swapfile is added if
// RAM is under 8 GB.
export const BOOTSTRAP_SH = `#!/usr/bin/env bash
set -Eeuo pipefail

ZCU_ROOT=/mnt/data/zcu-mainnet
GO_VERSION=1.21.13
REPO=https://github.com/blockchainmint1/zcu-geth.git
COMMIT=${ZCU.gethCommit}

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo bash bootstrap-zcu-node.sh)" >&2; exit 1; }

# 0) Survive SSH disconnects: re-exec detached and log everything.
LOG=/var/log/zcu-bootstrap.log
SELF=/root/bootstrap-zcu-node.sh
if [[ "\${ZCU_DETACHED:-0}" != "1" ]]; then
  if [[ -f "$0" ]]; then cp -f "$0" "$SELF"; fi
  [[ -f "$SELF" ]] || { echo "Save this script to $SELF and run: bash $SELF" >&2; exit 1; }
  : > "$LOG"
  ZCU_DETACHED=1 setsid nohup bash "$SELF" >>"$LOG" 2>&1 < /dev/null &
  BGPID=$!
  disown || true
  sleep 2
  echo "ZCU bootstrap running in background (pid $BGPID). Safe to close SSH."
  echo "Follow it with:  tail -f $LOG"
  exit 0
fi

exec >>"$LOG" 2>&1
echo "=== ZCU bootstrap started $(date -u) ==="

# ufw reload can briefly interrupt sessions; SSH stays allowed below.
export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a

# 1) Storage
mkdir -p "$ZCU_ROOT"


# 1) Base packages + firewall
apt-get update -y
apt-get install -y --no-install-recommends git build-essential curl ca-certificates jq ufw
ufw allow OpenSSH
ufw allow 31347/tcp
ufw allow 31347/udp
ufw allow 80,443/tcp
ufw --force enable

# 2) Go toolchain
if ! /usr/local/go/bin/go version 2>/dev/null | grep -q "go$GO_VERSION"; then
  curl -fsSL "https://go.dev/dl/go$GO_VERSION.linux-amd64.tar.gz" -o /tmp/go.tgz
  rm -rf /usr/local/go
  tar -C /usr/local -xzf /tmp/go.tgz
fi
export PATH=/usr/local/go/bin:$PATH
go version

# 3) Build geth from source
mkdir -p "$ZCU_ROOT/source" "$ZCU_ROOT/bin"
cd "$ZCU_ROOT/source"
if [[ ! -d zcu-geth/.git ]]; then
  git clone "$REPO" zcu-geth
fi
cd zcu-geth
git remote set-url origin "$REPO"
git fetch --force origin "$COMMIT"
git checkout --detach --force FETCH_HEAD
[[ "$(git rev-parse HEAD)" == "$COMMIT" ]] || { echo "Expected commit $COMMIT but checked out $(git rev-parse HEAD)" >&2; exit 1; }

MEM_GB=$(awk '/MemTotal/ {printf "%d", $2/1048576}' /proc/meminfo)
if (( MEM_GB < 8 )) && ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
fi

make geth
install -m 0755 build/bin/geth "$ZCU_ROOT/bin/geth"
"$ZCU_ROOT/bin/geth" version

# 4) Service user + layout
useradd --system --home-dir "$ZCU_ROOT" --shell /usr/sbin/nologin zcu || true
mkdir -p "$ZCU_ROOT"/{bin,config,keys,logs,geth-datadir}
chown -R zcu:zcu "$ZCU_ROOT"
chmod 0750 "$ZCU_ROOT/keys"

# 5) Genesis + static peers
cat > "$ZCU_ROOT/config/genesis.json" <<'JSON'
${GENESIS_JSON}
JSON

cat > "$ZCU_ROOT/config/static-nodes.json" <<'JSON'
${STATIC_NODES_JSON}
JSON

sudo -u zcu "$ZCU_ROOT/bin/geth" --datadir "$ZCU_ROOT/geth-datadir" init "$ZCU_ROOT/config/genesis.json"
cp "$ZCU_ROOT/config/static-nodes.json" "$ZCU_ROOT/geth-datadir/static-nodes.json"
chown zcu:zcu "$ZCU_ROOT/geth-datadir/static-nodes.json"

# 6) Published auth keys
cat > "$ZCU_ROOT/keys/root_public_key.pem" <<'PEM'
${ROOT_PUBLIC_KEY_PEM}
PEM

cat > "$ZCU_ROOT/keys/node_cert.pem" <<'PEM'
${NODE_CERT_PEM}
PEM

chown -R zcu:zcu "$ZCU_ROOT/keys"
chmod 0750 "$ZCU_ROOT/keys"
chmod 0644 "$ZCU_ROOT/keys"/*.pem
openssl x509 -in "$ZCU_ROOT/keys/node_cert.pem" -noout -subject -issuer

# 7) Public-IP launch script
cat > "$ZCU_ROOT/bin/start-mainnet-geth.sh" <<'BASH'
#!/usr/bin/env bash
set -u
cd /mnt/data/zcu-mainnet
EXTIP=$(curl -fsS https://api.ipify.org)
exec /mnt/data/zcu-mainnet/bin/geth \\
  --datadir /mnt/data/zcu-mainnet/geth-datadir \\
  --networkid 90031273 \\
  --port 31347 \\
  --nat extip:$EXTIP \\
  --syncmode full \\
  --snapshot=false \\
  --nodiscover \\
  --bootnodes "${ZCU.enodes.node1}@34.203.169.66:31347,${ZCU.enodes.node2}@34.204.141.211:31347,${ZCU.enodes.node3}@52.54.211.140:31347" \\
  --authrpc.addr 127.0.0.1 \\
  --authrpc.port 8751 \\
  --http \\
  --http.addr 127.0.0.1 \\
  --http.port 8747 \\
  --http.api eth,net,web3,debug,txpool,admin,scrypt \\
  --http.vhosts "localhost,127.0.0.1,node-zcu.honest.money" \\
  --http.corsdomain "*" \\
  --ws \\
  --ws.addr 127.0.0.1 \\
  --ws.port 8748 \\
  --ws.api eth,net,web3,debug,txpool,admin,scrypt \\
  --ws.origins "*" \\
  --zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem \\
  --zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem
BASH

chmod 0755 "$ZCU_ROOT/bin/start-mainnet-geth.sh"
chown zcu:zcu "$ZCU_ROOT/bin/start-mainnet-geth.sh"

# 8) Systemd unit
cat > /etc/systemd/system/zcu-geth.service <<'UNIT'
${SYSTEMD_UNIT}
UNIT

systemctl daemon-reload
systemctl enable --now zcu-geth

echo "ZCU node started. Watch logs with: sudo journalctl -u zcu-geth -f --no-pager"`;
