# ZCU pool Phase 1 — read-only follow-up (2026-12-09)

First refresh (22:16:49 UTC) passed: unit `zcu-mainnet-geth.service`, User=zcu, wrapper `/opt/zcu-mainnet/bin/start-mainnet-geth.sh` (no daemon-reload needed), binary 3b90e83a…e25c, client `Geth/v1.10.26-stable` (no commit suffix), both cert options, `--mine --miner.threads 1 --miner.etherbase 0xe3Aa…Bdfe`, eth.mining true, coinbase 0xe3aa…bdfe, head 73546 0x2d4967a5… mined by pool, three outbound peers node2/node1/node3, stratum `/var/stratum/stratum scrypt` (ubuntu) and yiimp-api on this host, RPC client is a local python3 (pid 2818797) on 127.0.0.1:8747, no fatal lines.
Gaps closed here: createAuxBlock requires an address argument; identify the python3 RPC client (merged-mining bridge?) and how it reconnects; show the full rootkey line in the wrapper.

```bash
bash <<'POOL_REFRESH2'
set -uo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
date -u
echo "=== Wrapper cert lines ==="; sudo grep -nE -- '--zcu\.(rootkey|authkey)' /opt/zcu-mainnet/bin/start-mainnet-geth.sh | cut -c1-200
echo "=== Aux work (same call the pool makes) ==="
curl -s -m 10 -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":1,"method":"scrypt_createAuxBlock","params":["0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe"]}' http://127.0.0.1:8747 | head -c 400; echo
echo "=== Local RPC clients ==="
for p in $(sudo ss -tnp | grep -E '127.0.0.1:(8747|8748) ' | grep -v geth | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u); do
  ps -ww -p "$p" -o user=,pid=,ppid=,lstart=,args=; systemctl status "$p" --no-pager 2>/dev/null | head -3
done
echo "=== Stratum ZCU accepted/submitted lines (last 10) ==="
sudo grep -hiE 'zcu' /var/log/yiimp/*.log /var/stratum/*.log 2>/dev/null | grep -viE 'full256 gate|skipped full256' | tail -10
echo "=== Last 5 ZCU blocks and times ==="
sudo -u zcu /opt/zcu-mainnet/bin/geth attach --exec 'var n=eth.blockNumber; for(var i=n;i>n-5;i--){var b=eth.getBlock(i); console.log(i+" "+b.miner+" "+b.timestamp)}' /opt/zcu-mainnet/geth-datadir/geth.ipc
echo 'POOL REFRESH2 COMPLETE — no changes made'
POOL_REFRESH2
```
