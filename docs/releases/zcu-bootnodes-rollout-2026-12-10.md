# ZCU AWS bootnodes rollout — one bundled approval, 2026-12-10

Bobby requested completion at 04:29 UTC and explicitly requested **one approval covering all three
hosts** at 04:30 UTC. At 04:31 he asked not to repeat the recent long inventory process. The separate
read-only inventory round is withdrawn; the replacement script performs its own fresh checks and is
the only command to run on each host.

## One approval requested

Approve the same reviewed script `docs/releases/zcu-add-aws-bootnodes-2026-12-10.sh` in this exact order:

1. node2 (`ip-10-7-16-154`)
2. node1 (`ip-10-7-3-195`)
3. node3 (`ip-10-7-36-88`)

Bobby's owner approval covers that sequence. No restart occurs until one bundled auditor YES covers
all three. After each host, paste its output; a successful result moves to the next host without a new
owner-approval round. Any STOP, ROLLBACK or HOLD stops the sequence and later hosts stay untouched.

## What the script does

- Confirms the named host, one active geth, sync complete and the running release SHA-256
  `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`.
- Saves the wrapper, live arguments, chain config and head in a new root-only backup directory.
- If bootnodes are absent, inserts exactly one setting before the existing `--datadir` line. If the
  exact setting is already present, it only restarts. A different existing setting is a STOP.
- Uses only the three AWS enodes from `public/zcu/static-nodes.json`. node-zcu is not a bootnode
  because its `discport=0`; it remains a static peer.
- Checks shell syntax, restarts only `zcu-mainnet-geth.service`, and requires service active within
  60 seconds, exactly one geth and the same running binary.
- Token-compares live arguments so the only permitted difference is the one bootnodes setting, and
  compares the chain config before/after.
- Requires the other three public-node identities and at least four total peers within 10 minutes;
  additional public peers are allowed.
- Requires a new block within 15 minutes and a same-height hash match on node-zcu plus, where
  applicable, rpc.zerochill.com. No new block or public disagreement is HOLD, not rollback.
- A service, binary, argument, config or peer failure restores the original wrapper and restarts once.
  No binary, chain data, firewall, API, economics, node-zcu, pool or other service is changed.

Normal path is roughly 3–5 minutes per host because blocks currently arrive every few minutes; the
script has hard 10-minute peer and 15-minute new-block limits rather than waiting indefinitely.

## Execution after the bundled auditor YES

Paste the script's contents on node2 using:

```bash
sudo bash
```

After node2 prints `node2 BOOTNODES DONE`, paste its output and run the same script on node1, then
node3. Do not run the script simultaneously on multiple hosts. There is no `geth init`, daemon reload,
manual editor session or separate preflight round.
