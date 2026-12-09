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
