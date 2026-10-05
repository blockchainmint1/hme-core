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
- [x] Public downloads rebuilt clean on real Ubuntu 22.04 and 24.04 boxes and uploaded to the v0.26.1 release — both verified by hash, no "-dirty"
- [ ] node-mempool firewall: 50001 (unencrypted wallet-server) is still open to the world — delete it, keep 50002

## Must happen before block 364,100
- [x] Build the private mining-capable v0.26.1 on Ubuntu 22.04 (proven: mined a regtest block; public build refused)
- [x] Pool box upgraded to v0.26.1 via TXC Pool's txc-swap-0261.sh (getblocktemplate -8 was a false alarm — missing segwit rule in the test call)

## Go-live backup plan (block 364,100)
- Every upgraded node keeps its old binary at /root/texitcoind-backup-v0.25.2; rollback = stop daemon, copy backup back, start
- Pool box rollback: TXC Pool's script with `ROLLBACK CONFIRM`
- Decision rules: partial fork → roll back only forked nodes; pool forks/can't mine → roll back pool FIRST (we control mining, old rules stay the real chain), then other nodes; slow blocks → wait, LWMA self-corrects in hours
- After 364,100, run node-canary.sh on any node for a 30-second hash-consensus check

## Later / housekeeping
- [ ] Backup RPC at a 4th provider (OVH Toronto or Paris) + Caddy HTTPS, then wire site failover into it
- [ ] Tor hidden-service node after launch (all three domains + six boxes sit on AWS)
- [ ] Decide node-omni's fate: run a real node on it or leave it build-box only (it currently shows red on the Monitor)
- [ ] Revoke the GitHub token pasted into chat earlier
- [ ] Delete the temporary build droplets now that both downloads are live (omni box is still needed as a build box — decide before deleting anything)
