# ZCU Change B execution evidence — 10 Dec 2026

## Connection details collected before opening

At 03:23–03:24 UTC, node1, node2, node3 and node-zcu each returned its current enode and block **73,653**.
The exact four-entry list is published in `public/zcu/static-nodes.json`; the certificate-free guide is
`public/zcu/README.md`, and the reviewed-release installer is `public/bootstrap-zcu-node.sh`.

## AWS — 03:28:43 UTC

CloudShell added `0.0.0.0/0` ingress for **31347/TCP** and **31347/UDP** on shared group
`sg-023174f10829988e9`, covering node1, node2 and node3. New rule IDs were
`sgr-07ef387edbab4232d` (TCP) and `sgr-092a3c90944712984` (UDP). Existing fleet-specific rules remain;
redundant-rule cleanup is separate. Internal RPC security-group rules were not changed.

Public RPC answered immediately afterward: `eth_blockNumber = 0x11fb6 = 73,654`.

## DigitalOcean — 03:29–03:30 UTC

node-zcu added public 31347 TCP/UDP rules. UFW also created IPv6 counterparts automatically; Bobby removed
exactly those two new IPv6 peer rules. Final status retains public IPv4 `31347/tcp` and `31347/udp` from
anywhere, existing specific peer allowances, and pre-existing SSH/HTTPS rules. No other rule was changed.

## Pool

No pool security-group, UFW, service, launcher or discovery change was made. The pool remains excluded from
public inbound peering, as the auditor required.

## Remaining acceptance gates

- Fresh throwaway Ubuntu 24.04 node uses release SHA-256
  `5549e78a918b38c65f47f0f6731a8ac369e3d06e8d837e645d3c41dee91b92f0`, the published four static nodes,
  no certificates and no operator-added peer, then synchronizes to the public tip.
- Existing peers remain on all five hosts; heads advance and match on both public RPC endpoints.
- The pool produces a post-opening block matching the public nodes.

Change B is **open but not closed** until those checks pass. No economic activation or chain configuration
change is included.

## Publication note

The repo-specific GitHub credential had expired and the organization blocked the other OAuth app. Bobby skipped
reauthorization, so no GitHub branch or pull request was created. Protected main remains unchanged. The public
guide and installer are delivered through this HME Core project instead; no website publication is claimed by
this evidence file.
