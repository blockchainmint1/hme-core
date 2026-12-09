# ZCU pool — Phase 1 result (2026-12-09)

Bobby (present as operator) ran the auditor-approved **pool Phase 1 only** procedure. Script ended DONE, no rollback, no hold.

- Step 1 22:33:01 UTC: backup `/opt/zcu-mainnet/phase1-backup-20261209T223302Z`; geth.orig 3b90e83a…e25c, wrapper.orig ebbb4c02…2ba5, unit e2ecf6ea…a85d, unit.cat b1e076f5…aea, wrapper.new 68dd9932…5956. Token diff removed only `--zcu.rootkey /opt/zcu-mainnet/keys/root_public_key.pem`; mining flags and authkey kept. Head 73558 0x39bfac7e…c34b matched node-zcu and rpc.zerochill.com.
- Step 2 restart 22:35:21 UTC (zcu-mainnet-geth.service only; adapter, stratum, yiimp-api untouched). New PID 755666, executable 3b90e83a… unchanged. eth.mining true, createAuxBlock answering, adapter active with new successful requests, no DISARM/RE-ARM lines. Same three peer IDs, all outbound. Config unchanged; no fatal/panic.
- Block 73559 0xb735954a253c7a7dea52ea6c5a5b50bf9d3fc24b75dfbfcfe887ba1f90703c6f, miner 0xe3aa…bdfe, matched node-zcu.honest.money and rpc.zerochill.com (independently rechecked by the workspace).

**Caveat:** 73559's header timestamp is 22:35:21, the same second the restart began. A header timestamp is set when work is created, so this does not prove 73559 was mined by the restarted process. The workspace will confirm the next block (73560+) mined by 0xe3aa…bdfe from outside before Phase 1 is declared fleet-complete; the auditor may require the same.

With that confirmation, all five hosts are through Phase 1. Phase 2 (release binary 5549e78a…) needs a fresh five-host refresh and its own sign-off.

## Post-restart block confirmed (22:39:40 UTC, workspace external check)
Block **73560** 0x3af27eafe049757a51d403e4380bd871c12603309d41e6dc2e1fd477f3803d9f, miner 0xe3aa…bdfe, timestamp 22:37:58 UTC (2 min 37 s after restart), identical on node-zcu.honest.money and rpc.zerochill.com. The restarted pool is producing blocks. **Phase 1 is complete on all five hosts** pending auditor acceptance.
