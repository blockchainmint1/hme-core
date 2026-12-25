<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Consensus patches (Send To Many, LWMA difficulty) ship as files in public/patches/ with a docs page; mainnet activation heights stay at placeholder 999999999 until announced — the workspace never edits the core repo directly.
- Chain documentation lives under `/chains/<chain>` (txc, isk, zcu); old `/code/*` and legacy development URLs redirect there so old links remain valid.
- Release zips for the Spinner must be named `txc-amd-ubuntu22-vX.Y.Z.zip` and unpack to `archive/artifacts/usr/local/bin/` with all four binaries (texitcoind, texitcoin-cli, texitcoin-tx, texitcoin-wallet) — the v0.26.1 rollout proved the spinner's installer paths require exactly that layout and name.
- Monitor outage alerts go to Telegram from the 15-minute poll, decided statelessly from recent checks (2 fails = down) so replays never spam — see src/lib/monitor-alerts.server.ts.
- Monitor polling requires a signed current 15-minute slot and an atomic database claim; scheduler credentials remain server-only to prevent public triggering and replay. On the self-hosted server the host's timed job calls the poll with a fixed bearer secret (MONITOR_POLL_SECRET) instead; the same slot claim applies.
- Self-hosted: no Lovable sign-in or connector gateway. Sign-in is email and password only; Telegram alerts go straight to api.telegram.org with the bot token in TELEGRAM_API_KEY.
- Node reports require an enabled per-node credential hash bound to node_key and asset; existing machines must be explicitly enrolled, never silently trusted or auto-enrolled.
- The shared node agent selects its collector from ASSET and persists explicit live CLI, daemon, data and service paths in its schedule; ISK must not probe TXC binaries or require Send To Many for a healthy verdict.
- Short install links require a validated user session and store no user passwords; the target generates its RPC password locally, with a one-day link expiry.
- Release installers verify a trusted checksum before unpacking; native Ubuntu archives and signed apt repositories replace compatibility-package scraping.
- Trusted archive URL cases derive the release tag from each checksum-map filename, so adding a release cannot bind its checksum to an obsolete tag.
- Keep compiled Python caches out of the static web root; deliberately linked consensus regression sources remain public for reproducibility.
- ZCU HTTP and WebSocket generators enforce wallet-safe APIs even for custom config; management access stays on local IPC because reverse proxies and origin checks are not authentication.
- The canonical Send To Many patch exists only under public/patches; never maintain a second documentation copy.
- ISK candidate build scripts use pinned, checksum-verified source and patches in isolated directories and never install or publish mining-capable outputs; consensus regression tests accompany the candidate so preparation cannot silently become deployment.
- ISK private packaging verifies the frozen binary manifest, labels archives PRIVATE-MINING and uses owner-only permissions; source publication scripts never upload candidate binaries, preventing private builds from entering public releases.
- ISK source delivery respects protected branches by submitting a review branch and pull request before tagging or releasing; never bypass repository protections to accelerate activation.
- ISK release variants are defined in a tested build matrix and built in separate native Ubuntu chroots; public builds use upstream block-all-mining and must reject mining RPCs, while private builds run block-acceptance tests before packaging.
- Existing ISK API-host upgrades preserve live executable names, configuration and containers, verify a pinned public archive before a clean daemon-only swap, and retain rollback binaries; this avoids disrupting dependent API/indexer services.
- Chain-page live fleet tables reuse the monitor report query and latest-per-node selection; dated network surveys remain explicitly historical so snapshots cannot be mistaken for current health.
- ISK yiimp swaps use the inspected service and private native archive, stop gracefully through RPC without forced killing, preserve all other process identities, and refuse old-version rollback across activation; this protects merged mining and consensus.
- Omni consensus bug fixes that only remove invalid state ship without an activation height and require a one-time -startclean reparse, so exploit transactions are invalidated retroactively on every node.
- TXC emergency recount evidence is judged only after sync; consensus comparisons require identical block heights and tip hashes, and node checks never substitute for the auditor's full two-node sign-off.
- ZCU source handoffs use review-only repository artifacts and draft pull requests; withdrawn candidates keep immutable patch evidence but their build entry points fail closed, preventing review publication from becoming deployment.
- ZCU revised review patches use a nil-disabled per-chain Scrypt fork schedule, full-length virtual startup history, and compatibility/fork-ID plus independent importing-path tests; unconfigured genesis must retain legacy rules so preparation cannot activate mainnet.
- EC2 rehearsal timing adjustments modify only checksum-verified test files in disposable source; retain production proof/difficulty checks and preserve failure status during cleanup so CPU limits cannot become consensus changes or false passes.

- Chain overview headings, current/proposed summaries and facts share browser-safe chain-content and ChainOverview modules; reuse the report query for each asset so pages cannot drift into snapshot health claims.
- ZCU work areas and dated milestones are maintained in a focused page component with immutable evidence links; separate code/test completion from live release status to avoid implying activation.
- ZCU release reproduction uses a named branch at the pinned commit and UTC; detached HEAD omits the linked commit date and changes the binary fingerprint.
- Geth console peer collectors use space-separated IDs converted to real newlines; console string escaping must not turn four peers into one line or weaken identity comparisons.
- ZCU Phase 2 config gates accept exactly baseline + zero-valued zcuUpgradeCoinbase (release always serialises it); any other difference rolls back — apply to every host's swap runbook.
