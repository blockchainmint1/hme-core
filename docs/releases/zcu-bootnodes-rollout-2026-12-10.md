# ZCU AWS bootnodes rollout — preparation, 2026-12-10

Owner request: Bobby said "let's get it done" at 04:29 UTC, then explicitly requested **one approval
covering node2, node1 and node3** at 04:30 UTC rather than three owner-approval rounds. This records
his approval for that exact ordered sequence, contingent on fresh preflights and one bundled auditor
YES. No host may restart before that auditor approval. Any failure or HOLD stops the sequence; later
hosts remain untouched and need a new decision after the issue is understood.

## Scope and order

1. node2 (`ip-10-7-16-154`, 34.204.141.211)
2. node1 (`ip-10-7-3-195`, 34.203.169.66 / rpc.zerochill.com)
3. node3 (`ip-10-7-36-88`, 52.54.211.140)

No change to node-zcu, the pool, `hme_pool_clean`, firewalls, chain data, binaries, APIs, economics or
the retired BlockScout service. No `geth init` and no daemon reload.

Add one `--bootnodes` option to each AWS wrapper, containing only node1, node2 and node3:

```text
enode://8912ce3458d1e3e43222fe05304694ac7e03321cdfe450b244748977a255d55b3d8bf6a676abb9de5a422c788cce7f50eb6f5f76659f493aa4af1732962bcbb1@34.203.169.66:31347,enode://4d50ae5351bb1ab56fa1488f8df06f99e7b1e2711e53341e88a55f24f6e5da723e3175b60aa138352ec72d73c4b9b179a9838811f75c0f243ee2cc0b20a1b28b@34.204.141.211:31347,enode://b9644b423154da471f15bb79c63eaa56289b0ac12bb0fa3792be602903ff8a0590f4ff9c13fba7139318d8b549c83baf5507796d8c3efa30575db2e93ab0473e@52.54.211.140:31347
```

Do not add node-zcu to `--bootnodes`: its published enode has `?discport=0`, which geth rejects as a
bootnode. It remains in `static-nodes.json`. Existing static peers and discovery remain enabled.

## Required gates for each later Step 1 / Step 2

- Running binary remains SHA-256 `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`.
- Step 1 is fresh (30-minute maximum age), saves the original wrapper and produces a candidate whose
  only change is one bootnodes option; shell syntax must pass before approval.
- Step 2 verifies that the live wrapper and binary have not changed since Step 1, installs only the
  candidate wrapper and restarts only the named service.
- Live arguments must equal baseline plus exactly that one option. No certificate flags return;
  discovery, extip and both API lists remain unchanged.
- Service active within 60 seconds, exactly one geth, running binary hash unchanged and chain config
  byte/value-equivalent to baseline. Failure of these gates rolls back the wrapper and restarts once.
- The four established core peer identities must return within 10 minutes. Additional public peers
  are allowed and must not be mistaken for a failure. Peer/identity collection below establishes the
  exact core IDs before a restart command is written.
- A new block must arrive within 15 minutes and match the designated public endpoint(s) at the same
  height. No new block or a public-hash disagreement is HOLD, not automatic rollback, on these
  non-producing nodes.
- node1's public RPC may be briefly dark during its restart; compare node1 against node-zcu. Check
  node2 and node3 against both rpc.zerochill.com and node-zcu.honest.money.

## Read-only inventory — run on each of node2, node1 and node3

This changes nothing and saves nothing. Paste each host's complete output.

```bash
bash <<'ZCU_BOOT_PREFLIGHT'
set -euo pipefail
case "$(hostname -s)" in
  ip-10-7-16-154|ip-10-7-3-195|ip-10-7-36-88) ;;
  *) echo 'STOP: node2, node1 or node3 only'; exit 1 ;;
esac
B=/mnt/data/zcu-mainnet/bin/geth
L=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
S=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc
U=zcu-mainnet-geth.service
H=5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0
echo "=== $(hostname -s) $(date -u) ==="
[ "$(systemctl is-active "$U")" = active ] || { echo 'STOP: service not active'; exit 1; }
[ "$(pgrep -cx geth)" = 1 ] || { echo 'STOP: expected exactly one geth'; exit 1; }
PID=$(pgrep -x geth)
[ "$(sudo sha256sum /proc/$PID/exe | awk '{print $1}')" = "$H" ] || { echo 'STOP: running binary differs'; exit 1; }
[ "$(sudo "$B" attach --exec 'eth.syncing' "$S")" = false ] || { echo 'STOP: still syncing'; exit 1; }
echo '-- running binary --'; sudo sha256sum /proc/$PID/exe
echo '-- live arguments --'; sudo ps -ww -p "$PID" -o args=
echo '-- wrapper --'; sudo cat "$L"
echo '-- bootnodes currently in wrapper --'; sudo grep -n -- '--bootnodes' "$L" || echo '(none)'
echo '-- static nodes --'; sudo cat /mnt/data/zcu-mainnet/geth-datadir/static-nodes.json 2>/dev/null || echo '(none at expected path)'
echo '-- enode --'; sudo "$B" attach --exec 'admin.nodeInfo.enode' "$S"
echo '-- peers (full IDs and addresses) --'; sudo "$B" attach --exec 'JSON.stringify(admin.peers.map(function(p){return {id:p.id,remote:p.network.remoteAddress}}))' "$S"
echo '-- head --'; sudo "$B" attach --exec 'eth.blockNumber+" "+eth.getBlock(eth.blockNumber).hash' "$S"
echo '-- chain config --'; sudo "$B" attach --exec 'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$S"
echo 'ZCU BOOT PREFLIGHT OK — read only'
ZCU_BOOT_PREFLIGHT
```

After these outputs, write each host's exact candidate-editor and restart step and submit them together
for the requested single auditor decision covering the ordered three-host sequence. Do not reuse a
generic text substitution without checking the actual wrapper formatting and current core peer IDs.
