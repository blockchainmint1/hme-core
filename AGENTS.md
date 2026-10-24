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
- Public development documentation lives under `/code`, organized by release and upgrade; legacy development URLs redirect into that section so old links remain valid.
- Release zips for the Spinner must be named `txc-amd-ubuntu22-vX.Y.Z.zip` and unpack to `archive/artifacts/usr/local/bin/` with all four binaries (texitcoind, texitcoin-cli, texitcoin-tx, texitcoin-wallet) — the v0.26.1 rollout proved the spinner's installer paths require exactly that layout and name.
- Monitor outage alerts go to Telegram from the 15-minute poll, decided statelessly from recent checks (2 fails = down) so replays never spam — see src/lib/monitor-alerts.server.ts.
