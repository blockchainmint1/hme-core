#!/usr/bin/env bash
# TEXITcoin box survey - READ ONLY.
# Tells you what a server is doing. Changes nothing, stops nothing.
# Usage:  sudo bash /tmp/survey.sh

echo "=================================================="
echo " BOX SURVEY  -  $(date -u '+%Y-%m-%d %H:%M UTC')"
echo "=================================================="

echo
echo "--- identity ---"
echo "hostname : $(hostname)"
echo "local ip : $(hostname -I 2>/dev/null)"
echo "public ip: $(curl -s --max-time 5 https://api.ipify.org 2>/dev/null)"
echo "os       : $(. /etc/os-release 2>/dev/null; echo "$PRETTY_NAME")"
echo "cpus     : $(nproc 2>/dev/null)   mem: $(free -m 2>/dev/null | awk '/Mem:/{print $2" MB"}')"
echo "uptime   : $(uptime -p 2>/dev/null)"
echo "booted   : $(uptime -s 2>/dev/null)"

echo
echo "--- disk ---"
df -h / 2>/dev/null | tail -n +1
echo "biggest folders under /home and /var:"
du -xh --max-depth=2 /home /var 2>/dev/null | sort -rh | head -12

echo
echo "--- crypto daemons running ---"
ps -eo user,etime,pcpu,rss,args 2>/dev/null | grep -i -e coind -e "bitcoin" -e "omni" -e geth -e monerod | grep -v grep
echo "(nothing above = no coin daemon running)"

echo
echo "--- all long-running processes (top 15 by memory) ---"
ps -eo user,etime,pcpu,pmem,args --sort=-rss 2>/dev/null | head -16

echo
echo "--- listening ports (who can be reached) ---"
(ss -tulpn 2>/dev/null || netstat -tulpn 2>/dev/null) | grep -v "127.0.0.1\|::1" | head -30

echo
echo "--- enabled services at boot ---"
systemctl list-unit-files --state=enabled --type=service --no-pager 2>/dev/null | head -40

echo
echo "--- failed services ---"
systemctl --failed --no-pager 2>/dev/null | head -20

echo
echo "--- web server / database present? ---"
for s in nginx apache2 httpd mysql mariadb postgresql php-fpm redis docker; do
  st=$(systemctl is-active "$s" 2>/dev/null)
  [ -n "$st" ] && [ "$st" != "inactive" ] && echo "$s: $st"
done
command -v docker >/dev/null 2>&1 && echo "docker containers:" && docker ps --format '  {{.Names}}  {{.Image}}  {{.Status}}' 2>/dev/null

echo
echo "--- websites served (nginx/apache site names) ---"
ls /etc/nginx/sites-enabled/ 2>/dev/null
grep -rhoP 'server_name\s+\K[^;]+' /etc/nginx 2>/dev/null | sort -u | head -20
grep -rhoP 'ServerName\s+\K\S+' /etc/apache2 2>/dev/null | sort -u | head -20

echo
echo "--- WALLET FILES (money!) ---"
find /home /root /var/lib /opt -maxdepth 5 -name "wallet.dat" -o -maxdepth 5 -name "wallets" -type d 2>/dev/null | head -20
echo "(anything listed = this box may hold coins - do NOT delete before backing up)"

echo
echo "--- scheduled jobs ---"
for u in root ubuntu; do
  echo "[cron for $u]"; crontab -l -u "$u" 2>/dev/null | grep -v '^#'
done
ls /etc/cron.d/ 2>/dev/null

echo
echo "--- recent logins (last 10) ---"
last -n 10 2>/dev/null | head -12

echo
echo "--- last activity: newest files touched in home dirs ---"
find /home /root -maxdepth 3 -type f -mtime -30 2>/dev/null | head -15
echo "(empty = nobody has touched this box in 30 days)"

echo
echo "=================================================="
echo " SURVEY DONE - copy everything above and paste it back"
echo "=================================================="
