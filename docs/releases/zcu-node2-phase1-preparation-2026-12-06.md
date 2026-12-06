# Node2 — first Phase 1 restart preparation

**Preparation only; no restart approval.** Bobby approved preparing this step at
21:42 UTC on 2026-12-06. The auditor reports independent release reproduction at
SHA-256 `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`.
That binary is **not installed in Phase 1**.

Parent procedure: `zcu-open-network-step-2026-12-06.md`, amended rev4.
Order remains node2 → DigitalOcean → node1 → node3 → pool, completing Phase 1
everywhere before any Phase 2 swap. This is not a replacement-pool installation.

## Exact intended change — not yet applied

Host: node2, `ip-10-7-16-154`, public address `34.204.141.211`.
Service: `zcu-mainnet-geth.service`.
Launcher: `/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh`.
Original executable: `/mnt/data/zcu-mainnet/bin/geth`.
Original SHA-256: `50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77`.

Remove only the following option and its argument from the launcher:

```text
--zcu.rootkey /mnt/data/zcu-mainnet/keys/root_public_key.pem
```

Retain `--zcu.authkey /mnt/data/zcu-mainnet/keys/node_cert.pem` and both files.
Keep the original binary, user, datadir, bootnodes, NAT, discovery setting, APIs,
service unit and firewall rules unchanged. Do not run `geth init`.

## Read-only refresh — safe to run now on node2

This captures the current launcher, binary, chain settings, peers and recent
service messages. It does not create backups, edit files or restart anything.
Do not paste wallet secrets or certificate contents; this command reads neither.

```bash
bash <<'CHECK'
set -euo pipefail
[ "$(hostname -s)" = "ip-10-7-16-154" ] || {
  echo 'STOP: run this only on node2.'; exit 1;
}
binary=/mnt/data/zcu-mainnet/bin/geth
launcher=/mnt/data/zcu-mainnet/bin/start-mainnet-geth.sh
socket=/mnt/data/zcu-mainnet/geth-datadir/geth.ipc
expected=50e5f657d0a081cb19c56e7488b31c5daa80b2b75d0ad0af6a127167698bff77
printf '\n=== Host and UTC time ===\n'
hostname; date -u
printf '\n=== Original binary ===\n'
actual=$(sudo sha256sum "$binary" | awk '{print $1}')
printf '%s  %s\n' "$actual" "$binary"
[ "$actual" = "$expected" ] || {
  echo 'STOP: original binary fingerprint changed.'; exit 1;
}
sudo "$binary" version
printf '\n=== Service and exact launcher ===\n'
systemctl is-active zcu-mainnet-geth.service
sudo systemctl cat zcu-mainnet-geth.service
sudo sha256sum "$launcher"
sudo cat "$launcher"
printf '\n=== Complete process arguments ===\n'
sudo ps -ww -C geth -o user,pid,ppid,args
sudo test -S "$socket" || {
  echo 'STOP: expected local socket missing.'; exit 1;
}
printf '\n=== Stored chain settings ===\n'
sudo "$binary" attach --exec \
  'JSON.stringify(admin.nodeInfo.protocols.eth.config)' "$socket"
printf '\n=== Peer identities and current head ===\n'
sudo "$binary" attach --exec \
  'JSON.stringify({head:eth.getBlock("latest"),peers:admin.peers.map(function(p){return {id:p.id,name:p.name,network:p.network}})})' "$socket"
printf '\n=== Sync state ===\n'
curl --fail --max-time 10 -sS -H 'Content-Type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"eth_syncing","params":[]}' \
  http://127.0.0.1:8747
printf '\n\n=== Established node connections ===\n'
ss -tn state established '( sport = :31347 or dport = :31347 )'
printf '\n=== Recent ZCU messages ===\n'
sudo journalctl -u zcu-mainnet-geth.service -n 30 --no-pager
CHECK
```

Review output before preparing executable maintenance commands. Check original
version/hash, exactly one target process, rootkey/authkey present, unchanged
stored payout `0xe3aa1b921b0865e4092eb2ce2672fcac3990bdfe`, no scheduled upgrade,
sync false, and the same four peer identities (node1, node3, DO, pool).
Refresh the other hosts' heads/configs and compare identical height/hash; node2
must be within two blocks. The pool must still see all three AWS nodes.
Confirm temporary AWS/DO restrictions remain in effect before maintenance.

## Attended execution plan — held until separately approved

1. Confirm Bobby is present for the full two-phase session and explicitly approves
   starting live maintenance; preparation approval does not satisfy this.
2. Create owner-only, separate backups of the original binary, launcher and service
   definition. Record hashes and baseline config/peer identities. Backups must
   exist and verify before changing the launcher.
3. Prepare a candidate launcher and inspect its diff: exactly the rootkey option
   and its path disappear. Preserve file ownership and permissions. Verify shell
   syntax. Stop if the launcher differs from the inventoried form.
4. Apply the reviewed launcher and restart **only** node2's ZCU service. Do not
   reload systemd for a launcher-only edit. No certificate deletion or binary swap.
5. Within five minutes check active service, original binary fingerprint, rootkey
   absent/authkey present, all four original peer identities restored, unchanged
   chain config, and no new fatal/error messages. Compare common-height hashes
   across hosts and observe a newly produced block propagate before proceeding.
   A five-minute block gap alone is not failure at 180-second target spacing;
   hold progression until propagation is demonstrated.
6. Stop on any failed check. Phase 1 rollback restores the verified original
   launcher, then restarts only node2's ZCU service and verifies baseline peers.
   Do not change chain data, force-kill processes or restart stratum/other coins.

No live execution command is supplied here: refreshed evidence and explicit
maintenance approval are still required. Phase 2 rollback differs; use the parent
procedure rather than restoring strict rootkey settings to a certificate-free network.