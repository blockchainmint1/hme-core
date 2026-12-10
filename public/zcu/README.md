# Run a public ZCU Mainnet node

ZCU Mainnet uses chain ID **90031273** and peer port **31347 TCP/UDP**. Public nodes do not need certificate flags, certificate files, wallet keys or mining RPC access.

The reviewed client is **v1.10.26-zcu-review2**, built from commit **a73df0087d8175b743e42a71a3b95533cea1f7fc**. Its SHA-256 is:

```text
5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
```

## Quick install on a fresh Ubuntu 24.04 x86_64 server

Download and inspect the installer before running it:

```bash
curl -fsSLO https://core.honest.money/bootstrap-zcu-node.sh
less bootstrap-zcu-node.sh
sudo bash bootstrap-zcu-node.sh
```

The installer verifies the reviewed release fingerprint, initializes only a new data directory, installs the four public static peers, and starts a non-mining node. RPC and WebSocket stay on localhost. It does not change SSH settings, install certificates, activate economic changes, or reinitialize an existing chain database.

Allow **31347 TCP and UDP** in the server's cloud firewall. The installer adds those two rules only when UFW is already active; it does not enable UFW or change remote-login rules.

Check progress:

```bash
sudo systemctl status zcu-geth --no-pager
sudo /mnt/data/zcu-mainnet/bin/geth attach --exec 'eth.blockNumber' /mnt/data/zcu-mainnet/geth-datadir/geth.ipc
sudo /mnt/data/zcu-mainnet/bin/geth attach --exec 'admin.peers.length' /mnt/data/zcu-mainnet/geth-datadir/geth.ipc
```

Compare the block number with `https://rpc.zerochill.com`. A fresh node must download historical blocks before it reaches the public tip.

For the formal acceptance check, the [outside sync test](https://core.honest.money/zcu/outside-sync-test.sh) requires a peer, waits for a newly advanced public block, and matches that block's hash on the fresh node and both public RPC services.

## Configuration files

- [Mainnet genesis](https://core.honest.money/zcu/mainnet-genesis.json)
- [Four public static nodes](https://core.honest.money/zcu/static-nodes.json)

Use `static-nodes.json` only with the genesis above and chain ID 90031273. Do not run `geth init` against an existing data directory.

A future economics activation will be announced together with a new published genesis and an activation height. Every outside node must re-initialize with that genesis before the announced height, or it will fall off the network.

## Public peer addresses

- **node1:** `enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347`
- **node2:** `enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347`
- **node3:** `enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347`
- **node-zcu:** `enode://f13c4ee48d08956c5efad61395774cce99cf15a5323d2524b415c3e5ef857c05eb3d0b0d6b62b97644982cf1a8d2961248eea826f87bc0499d7d871900c9ee1b@165.232.175.40:31347?discport=0`

node-zcu runs without peer discovery, so it belongs in `static-nodes.json` only; never pass it to `--bootnodes` (geth refuses to start with "missing UDP port").

These four nodes reported the same block **73,653** when the list was collected on 10 December 2026. That is collection evidence, not a live health claim.

## Wallet access

- RPC: `https://rpc.zerochill.com`
- Explorer: `https://mempool.zerochill.com`
- Chain ID: `90031273` (`0x55dc4a9`)
- Currency: ZCU, 18 decimals

Do not expose `admin`, `miner`, `personal`, account-unlocking or pool-mining APIs publicly. The reviewed economic changes remain switched off and have no activation height.
