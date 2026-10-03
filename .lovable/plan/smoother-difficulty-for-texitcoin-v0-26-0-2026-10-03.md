# Smoother difficulty for TEXITcoin (v0.26.0)

## What changes for people
- Difficulty adjusts a little every block instead of jumping every 40 blocks.
- The 2-hour "slow stretch then fast stretch" pattern goes away. Blocks stay near 3 minutes on average with far fewer bunched-up long waits.
- Every TXC node must upgrade before a set switch-over block. Before that block, nothing changes. This is a version 0.26 release (rule change), not a 0.25.x fix.

## The rule
- Use LWMA (linearly weighted moving average). Many proof-of-work coins use it for this exact problem.
- It looks at the last 60 blocks and gives recent blocks more weight. It recalculates every block.
- Safety limits: each block's measured time is clamped so fake timestamps can't push difficulty around.
- It switches on at a fixed height (`nLwmaHeight`). Before that height the current 40-block rule stays exactly the same, so the past chain checks the same way it always has.
- At the switch-over block, difficulty starts from the current level, so there is no sudden jump.

## How we prove it before shipping
1. **Replay simulation (on core.honest.money):** a new page runs the last 5,000 real TXC blocks through the old and new rules side by side, and charts how difficulty and long gaps would have looked. It shows the seesaw flattening before anyone touches a node.
2. **Patch:** `public/patches/lwma-difficulty.patch`, built the same way as the Send To Many patch. It changes `pow.cpp`, `consensus/params.h`, and `chainparams.cpp` (mainnet height set to a placeholder, regtest/testnet active from genesis).
3. **Regtest test on node-omni:** exact copy/paste steps. Mine blocks with varying timing, then confirm difficulty moves smoothly every block.
4. **Old-vs-new check:** a node on the old version and a node on the new version sync the same chain up to the switch-over height and must agree completely.
5. **Pool check:** confirm yiimp on node-pool handles per-block difficulty. It reads difficulty from the node on each new block, so no pool changes are expected.

## Rollout
- Bundle it with Send To Many in v0.26.0, so operators upgrade once.
- Add a "v0.26.0" entry to the Versions page and new steps on the Patch page.
- Pick the switch-over block only after the peer survey shows the network has upgraded. Announce it at least 2 weeks ahead.
- ISK: same change at its own height, once we confirm ISK uses the same 40-block rule.

## Open questions
- Should it ship together with Send To Many in v0.26.0, or on its own first?
- Should ISK get the same change in the same release?

## Technical details
- LWMA-1 (zawy12), N=60, T=180s. Solvetime clamp [-6T, 6T]. Uses the same Scrypt pow limit. The fork is gated in `GetNextWorkRequired` by `pindexLast->nHeight + 1 >= params.nLwmaHeight`.
- Before writing the patch, we'll read the real retarget values in the `blockchainmint1/texitcoin` repo (`nPowTargetTimespan`/`nPowTargetSpacing`) to confirm the 40-block / 3-minute numbers.
- This workspace only holds the spec and patch. Bobby applies the C++ change to the repo, the same way as Send To Many.
