# v0.26.1 Rollout

## Done
- [x] Send To Many, LWMA-1, mainnet checkpoint 362494 all merged into master
- [x] v0.26.1 tagged (buildable code), GitHub release has the correct download: txc-amd-ubuntu22-v0.26.1.zip, 4 binaries in archive/artifacts/usr/local/bin/, sha256 85b8b033…bed63d
- [x] Go-live block picked: 364,100 (~Oct 6 ~16:30 UTC) — STM + LWMA both switch on there
- [x] Owned nodes on v0.26.1: node1, node2, node3 (Helsinki), node-txc (main RPC, OS raised to 24.04), node-mempool, Pionex box
- [x] Reporting agent refreshed on node-txc, node-mempool, node3 — all report "bulk send: true", verdict ok
- [x] Pionex box rebuilt clean: locked to Pionex's four IPs, RPC behind HTTPS (node1-pionex.texitcoin.org), reporting to Monitor
- [x] mempool box firewall: 3389 rule deleted (nothing listened on it)
- [x] Mining-capable build stays private — never on GitHub

## In progress
- [ ] Rebuild the v0.26.1 download on a real Ubuntu 22.04 box so partners on 22.04 can use it (build running on the new 22.04 box; check `systemctl is-active txcbuild`, then upload to the release)
- [ ] node-mempool firewall: 50001 (unencrypted wallet-server) is still open to the world — delete it, keep 50002

## Must happen before block 364,100
- [ ] Build the private mining-capable v0.26.1 on Ubuntu 22.04 (the pool box is 22.04; the 24.04 mining build will not run there)
- [ ] Run a v0.26.1 node on 22.04 and use it as the pool's test RPC before touching the pool box
- [ ] Upgrade the pool box last, with the MINING_REQUIRED=1 canary first; swap the node program only, never the mining software
- [ ] node-pool is still v0.25.2 (agent reports "bulk send: false", verdict warn) — it must be on v0.26.1 or it forks away at 364,100

## Later / housekeeping
- [ ] Backup RPC at a 4th provider (OVH Toronto or Paris) + Caddy HTTPS, then wire site failover into it
- [ ] Tor hidden-service node after launch (all three domains + six boxes sit on AWS)
- [ ] Decide node-omni's fate: run a real node on it or leave it build-box only (it currently shows red on the Monitor)
- [ ] Revoke the GitHub token pasted into chat earlier
- [ ] Delete the temporary build droplets once the 22.04 download is live
