# Next up (post v0.26.1)

Archive of the v0.26.1 rollout: docs/releases/v0.26.1-rollout.md

## Loose ends from v0.26.1
- [ ] node-mempool: close 50001 (plaintext wallet-server), keep 50002
- [ ] Revoke the GitHub token pasted into chat
- [ ] Clean stale node identities off the Monitor (old pre-upgrade names still listed)
- [ ] node-omni: run a real node or mark build-box only (shows red)
- [ ] TXC Pool: add segwit rules to its swap-script canary; pool runs hand-started — move to a service
- [ ] Delete temporary build droplets (keep one 22.04 + one 24.04 builder)
- [ ] First real Send To Many on mainnet (with TXC Web Wallet / TXC Tokens)

## Resilience
- [ ] Backup public RPC off AWS (OVH) + HTTPS, then site failover
- [ ] Tor hidden-service node

## Approved audit quick fixes
- [ ] Lock monitor poll and authenticate node reports; coordinate scheduler and existing agent rollout
- [ ] Verify release downloads and remove plaintext compatibility-package downloads
- [ ] Remove the obsolete Send To Many patch copy
- [ ] Stop storing passwords in short install links and restrict link creation
- [ ] Harden ZCU installer HTTP and WebSocket API defaults
- [ ] Verify tests, installer output, and endpoint access
- [ ] ZCU source alignment — waiting for confirmation of the canonical live source
- [ ] Public fleet information policy — waiting for Bobby's visibility decision

## v0.27.0 candidates
- [x] Checkpoint security — shipped in v0.26.1 (checkpoint 362,494); add newer checkpoints each release
- [ ] Rolling checkpoint: nodes reject reorgs deeper than 2,000 blocks (~4–5 days); keep one hardcoded checkpoint per release for new nodes
- [ ] Multi-OP_RETURN / larger payloads so wallets can send to more than 7 receivers per tx
- [ ] Reproducible build + published release hashes on /code
