#!/usr/bin/env bash
set -Eeuo pipefail

ZCU_ROOT=/mnt/data/zcu-mainnet
GO_VERSION=1.21.13
REPO=https://github.com/headsortales/zcu-geth.git
COMMIT=0060dcca0fb2ece1f55950497d7156fe87028ca9

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo bash bootstrap-zcu-node.sh)" >&2; exit 1; }

# 0) Storage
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
git fetch --all --tags
git checkout "$COMMIT" 2>/dev/null || git checkout phase4-auxpow-merged-mining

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
  "enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347"
]
JSON

sudo -u zcu "$ZCU_ROOT/bin/geth" --datadir "$ZCU_ROOT/geth-datadir" init "$ZCU_ROOT/config/genesis.json"
cp "$ZCU_ROOT/config/static-nodes.json" "$ZCU_ROOT/geth-datadir/static-nodes.json"
chown zcu:zcu "$ZCU_ROOT/geth-datadir/static-nodes.json"

# 6) Published auth keys
cat > "$ZCU_ROOT/keys/root_public_key.pem" <<'PEM'
-----BEGIN PUBLIC KEY-----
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
-----END PUBLIC KEY-----
PEM

cat > "$ZCU_ROOT/keys/node_cert.pem" <<'PEM'
-----BEGIN CERTIFICATE-----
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
-----END CERTIFICATE-----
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
exec /mnt/data/zcu-mainnet/bin/geth \
  --datadir /mnt/data/zcu-mainnet/geth-datadir \
  --networkid 90031273 \
  --port 31347 \
  --nat extip:$EXTIP \
  --syncmode full \
  --snapshot=false \
  --nodiscover \
  --bootnodes "enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347,enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347,enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347" \
  --authrpc.addr 127.0.0.1 \
  --authrpc.port 8751 \
  --http \
  --http.addr 127.0.0.1 \
  --http.port 8747 \
  --http.api eth,net,web3,debug,txpool,admin,scrypt \
  --ws \
  --ws.addr 127.0.0.1 \
  --ws.port 8748 \
  --ws.api eth,net,web3,debug,txpool,admin,scrypt \
  --zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem \
  --zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem
BASH

chmod 0755 "$ZCU_ROOT/bin/start-mainnet-geth.sh"
chown zcu:zcu "$ZCU_ROOT/bin/start-mainnet-geth.sh"

# 8) Systemd unit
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

echo "ZCU node started. Watch logs with: sudo journalctl -u zcu-geth -f --no-pager"
