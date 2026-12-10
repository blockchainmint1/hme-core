# ZCU outside sync test — result (2026-12-10)

Result: PASS (one public endpoint).

- Fresh Ubuntu 24.04 host ip-172-31-35-21, no certificates, installed from release v1.10.26-zcu-review2 (SHA-256 5549e78a…92f0 verified by installer).
- First start failed: node-zcu bootnode carried `?discport=0` ("missing UDP port"). Fixed by bootnodes = node1/node2/node3 only; node-zcu remains a static peer. Commits 0ac9c3b, e97f88e, 2f645d9.
- 03:44 UTC: chain 0x55dc4a9 (90031273), block 73,658, 4 peers.
- 03:45 UTC: block 73,657 hash 0x1c730a29b4bca73581a9407016f795e80308ca769c68ad693b1b44f0fb7e3ddf on the fresh node and on https://rpc.zerochill.com — identical.
- rpc2.zerochill.com returned nothing; that address was unverified and is not a known endpoint. Second comparison not performed.
- Pool firewall unchanged. Nothing on the five live servers changed.
