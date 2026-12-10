**Change A: YES as written. Change B: YES for the three AWS nodes and node-zcu, NO for the pool.** Recorded in the review document.

**Change A** (close 8080, restrict SSH to the Instance Connect range on node1, node2, node3). The evidence holds: nothing listens on 8080, and every recorded login came from 18.206.107.24/29, which is the correct EC2 Instance Connect range for us-east-1. Authorize before revoke is the right order and nothing restarts. Two conditions:

- **Before the revoke**, confirm with the hired developer that they log in through the Instance Connect button and not from their own address. The `last` output covers only the current log file, so it cannot rule out an older habit.
- **After the change**, a fresh browser Instance Connect login to each of the three hosts must succeed, and rpc.zerochill.com must answer. Rollback is a console re-authorize, so lockout is recoverable either way.

A follow-up that is not a gate: on node3, read the SSH journal and `lastb` for the last 30 days for any accepted login from outside the Instance Connect range, and review authorized_keys. The attempt from 36.108.168.47 was only an attempt as reported. An accepted login from an unknown address would be an incident, not hygiene.

**Change B** (open 31347 TCP and UDP to the world). Approved for the shared node group covering node1, node2 and node3, and for node-zcu's UFW. Declined for the pool: drop the authorize on the pool's security group and the pool's UDP line. The pool is the sole producer, already holds static connections to all four public nodes, runs with discovery off, and gains nothing from inbound strangers. Its group stays at 31347/tcp from the three AWS nodes. One shared-group change covering three hosts is acceptable here because nothing restarts and rollback is a pure revoke.

Gates for closing B, beyond the ones in the file:

- **Publish the enodes first.** An open port is useless until outsiders can learn an enode. The corrected static-nodes list and README, with the four public enodes and no certificate flags, PEM files or scan.zerochill.com, must go out as part of B.
- **The acceptance test is a real sync**, not a TCP reach. A fresh node on the throwaway test machine, running release binary 5549e78a…, with the published static nodes, no certificate and no help from the fleet operator, must connect and reach the public tip.
- Peer counts hold on all five, heads advance and match on both public endpoints, the pool mines a block.

One standing note for the later discovery request: when `--nodiscover` comes off any launcher, `--bootnodes` must carry the four public ZCU enodes, or the node joins the Ethereum Foundation DHT. UDP 31347 is unused until then.

Proceed with A on Bobby's go-ahead. Send me the post-change evidence for A, then the B commands with the pool lines removed and the static-nodes and README text, and I will confirm from outside after each.- 03:08 UTC Bobby: he is the only login user and uses only EC2 Instance Connect (Change A pre-revoke condition).
- 03:09 UTC Bobby approved Change A.
