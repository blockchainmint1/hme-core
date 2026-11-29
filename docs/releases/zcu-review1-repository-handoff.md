# ZCU review1 repository handoff

- Draft auditor review: https://github.com/blockchainmint1/hme-zcu-geth/pull/1
- Branch: `review/zcu-audit-hold-2026-11-29`
- Review commit: `cb3ed5dae062fbada3f4bf4652d4f6e26ba3f252`
- Package: `review/zcu-review1-2026-11-29/`
- Workspace canonical patch: `public/patches/zcu-review1.patch`
- Patch SHA-256: `ccd6813f85b08bc215b5fd8ecffb448d4e07da00034cd854a2d065d7e825b713`

The package delivers the tested standalone patch with fourteen changed/new source and test files, the exact reproduction script and three delivery tests, detailed review notes, sanitized real importing-path evidence, and checksums. The existing six-file historical evidence package remains unchanged. The root README links the new work without implying deployment approval.

All six affected Go packages passed on the candidate and after clean extraction/patch application. Ten Python delivery tests passed. The source-only reproduction recipe completed successfully. Three real Scrypt-backed private blocks crossed a test-only activation, returned successful pool API acknowledgements, and matched an independent observer's actual consensus/state imports, including exact old/new reward balances. The private run passed in 231.43 seconds.

No root active Go source, main branch, workflow, tag, release, binary publication, production config, live node, pool or stratum was changed. The patch must be reviewed/applied only in isolated source; mainnet remains unscheduled. Certificate acceptance, duplicate-child AuxPoW, production pool payload coverage and remaining audit findings are not resolved by this handoff. See `zcu-review1-2026-11-29.md` for exact reproduction instructions and limitations.