# ZCU pool adapter reconnect check (read-only, 2026-12-09)

```bash
bash <<'ADAPTER_CHECK'
set -uo pipefail
[ "$(hostname -s)" = ip-172-31-83-232 ] || { echo 'STOP: pool only'; exit 1; }
date -u
systemctl --no-pager cat zcu-adapter-v6.service
systemctl --no-pager show zcu-adapter-v6.service -p Restart -p RestartUSec -p NRestarts -p ActiveEnterTimestamp
F=/opt/zcu-adapter/adapter-v6.py
sudo wc -l "$F"; sudo sha256sum "$F"
echo '=== Connection / retry / exit logic ==='
sudo grep -nE 'import|8747|8748|http|url|connect|Session|socket|retry|reconnect|sleep|except|raise|sys\.exit|exit\(|while True|timeout|fail' "$F" | cut -c1-180 | head -120
echo '=== Adapter log, last 15 lines ==='
sudo journalctl -u zcu-adapter-v6.service --no-pager -n 15 | cut -c1-200
echo 'ADAPTER CHECK COMPLETE — no changes made'
ADAPTER_CHECK
```

## Result (22:25:13 UTC)
Unit Restart=always, RestartSec=5, NRestarts=0, active since 2026-10-03; logs to /var/log/zcu-v6.log; adapter-v6.py 318 lines, sha256 0b265eb1…559e; geth at http://127.0.0.1:8747 per call (aiohttp ClientSession, per-call timeout, never raises). **Risk:** after FAIL_TRIP (default 5) consecutive geth failures it SELF-DISARMs. A geth restart will trip it. Whether success re-arms (line 68 resets fails) is unverified; second read below.

```bash
sudo sed -n '1,13p;20,80p' /opt/zcu-adapter/adapter-v6.py; sudo grep -n 'disarm' /opt/zcu-adapter/adapter-v6.py; sudo grep -vE '^\s*#' /etc/zcu-adapter-v6.env | sed -E 's/(PASS|SECRET|TOKEN|KEY)[A-Z_]*=.*/\1=<hidden>/I'; sudo tail -n 15 /var/log/zcu-v6.log | cut -c1-200
```
