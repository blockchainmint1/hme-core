# ISK node2 candidate build

The copy/paste script delivered with this preparation builds the pinned upstream commit `91e9fe79d3f08faee992617398a8d8e9a711d62a` with the canonical `public/patches/isk-v1.1.3.patch`. Both downloads are SHA-256 checked. Builds remain private, under a fresh `/root/isk-v113-build-*` directory, with one compiler job and low scheduling priority.

The script does not install binaries, change node settings, restart the live node, push to GitHub, or choose an activation block. Mainnet activation remains 999999999. Build dependencies and, if needed, a separate temporary swap file are the only system changes; no existing swap file is replaced.

Additional C++ tests are maintained in `public/install/isk-upgrade-tests.cpp` and embedded in the delivered script. They test address selection before/at/after activation, 180-second spacing, 60-block averaging, and exact LWMA targets across normal/fast/slow/capped histories and the activation boundary. They run on node2 after compilation. They do not replace private-chain acceptance/rejection tests for coinbase scripts, AuxPoW, or rollout checks.

Status: source download/checksum and patch dry-run verified locally; script shell syntax checked. Compilation and candidate C++ tests await node2 output. The result is a test candidate, not a release archive; it still identifies as the upstream 1.1.2 version until release versioning is prepared.