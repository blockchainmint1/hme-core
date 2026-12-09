# ZCU node1 — Phase 1 result (2026-12-09)

## Outcome and scope

Bobby completed the auditor-approved **node1 Phase 1 only** procedure. The supplied
Step 2 output reached `NODE1 STEP2 DONE — Phase 1 passed` without rollback. Node1,
DigitalOcean and node2 have now completed Phase 1: **three of five hosts**. Auditor
acceptance of this result is still pending; node3, pool, Phase 2, public P2P and
economics changes remain unauthorized.

## Timeline and preparation

- Read-only refresh: **02:47:52 UTC**; original binary/build, legacy economics,
  sync state, four peer identities and absence of `44.221.253.136` verified.
- Auditor approved node1 Phase 1 only at **02:49 UTC**; Bobby approved the
  node1-only maintenance window at **02:58 UTC**.
- Pool check: **02:59:22 UTC**; all three expected AWS node IDs present.
- Step 2 restart: **02:59:56 UTC**.

Step 1 prepared a wrapper whose only change was removal of:

```text
--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem
```

The service unit, executable, process user, chain data and certificate files were
not replaced or deleted. The running process remains `zcu` and retains
`--zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem`.

## Post-restart evidence

Running executable SHA256 exactly matches the approved original:

```text
50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
```

The process has no rootkey option. Step 2's service, single-process, original
running hash, stored-config and fatal/panic gates passed according to the supplied
output. The same four peer IDs returned:

```text
5086a904b050ced769da37d85604b819b498acc3e6cf2c9f38a379ede9094864
7d833ca7adf2e1549b4db00f8e2f941d64ac31240fe053d5ef8f6465a7a07c69
c4cac9c1a0d5886dd4551ee836e328b3ad473fcad156da439d46a05c46f2a9ca
f2ed0e85ab58973f341d4e455c3e8948bf1bb30201076b6dc6a1f20f54f3be7c
```

Established port-31347 connections show node1 dialing node2 and node3, with
DigitalOcean and pool connected inbound. Peer direction was intentionally not a
pass/fail condition; all four required identities returned.

```text
10.7.3.195:45520 -> 10.7.16.154:31347
10.7.3.195:55892 -> 10.7.36.88:31347
165.232.175.40:34498 -> 10.7.3.195:31347
100.51.160.163:49772 -> 10.7.3.195:31347
```

From baseline block **73162**, node1 received block **73163**:

```text
0xf5a60805516e2c43ab62aacde2b4687305264db9c9a73e9e93262bf29359f24f
```

The workspace independently queried both `https://rpc.zerochill.com` and
`https://node-zcu.honest.money` at height 73163. Both returned the exact hash above.
The public RPC also answered with the unchanged client:

```text
Geth/v1.10.26-stable-0060dcca/linux-amd64/go1.21.13
```

DigitalOcean remains on its original `a877cbb2` client, as expected for Phase 1.
No network split was observed.

## Auditor handoff and stopping point

Please review and accept node1 Phase 1. No further live action is requested in this
packet. Node3 and pool still require their own fresh evidence, auditor decisions and
Bobby approvals. Phase 2 certificate-free binaries, firewall opening and the ZCU
wallet/cadence/reward upgrade remain separate and on hold.

This record uses operator-supplied output plus independent public RPC checks; the
workspace did not access or restart the server.

## Auditor acceptance (2026-12-09, 21:39 UTC external check)

Node1 Phase 1 accepted as complete. Both public nodes hold 73,163 at node1's hash, tip 73,537, not syncing; peers 4 and 3; scan.zerochill.com normal. Three of five hosts through Phase 1, no partition. Sound stopping point.

Node3 gates (next, separately approved): record BlockScout's latest indexed block before the edit, then confirm a new indexed block and working tracing; four expected peers (node1, node2, pool, node-zcu), node3 dials node1/node2, all four back within 10 minutes; peers may be read over loopback HTTP admin or IPC; baseline 50e5f657…/build 0060dcca; roll back if scan.zerochill.com indexes no new block within 15 minutes of service active. Pool last: Yiimp reconnects/submits and a new block is seen on all four other nodes.
