<div align="center">

# HME Core

### Honest money, built in the open.

**The engineering home for the Honest Money ecosystem — protocol upgrades, public documentation, node tooling, and live network health across TXC, ISK, and ZCU.**

[![Honest Money Ecosystem](https://img.shields.io/badge/Honest_Money-Ecosystem-C48A3A)](https://honest.money)
[![Networks](https://img.shields.io/badge/Networks-TXC_%7C_ISK_%7C_ZCU-17211C)](https://core.honest.money/chains)
[![Built in the open](https://img.shields.io/badge/Built_in_the_open-%E2%9C%93-2F6B4F)](https://core.honest.money/monitor)

[Visit HME Core](https://core.honest.money) · [Explore the chains](https://core.honest.money/chains) · [Check network health](https://core.honest.money/monitor) · [Run a node](https://core.honest.money/setup)

</div>

---

## What is Honest Money?

The **Honest Money Ecosystem (HME)** is the umbrella for our networks, coins, tools, apps, and services. We build and operate them in public: the specifications, patches, rollout plans, monitoring, and operational lessons are available for the people who rely on them.

HME Core is where that engineering work comes together.

- **Develop** protocol improvements and practical network tooling.
- **Document** what is changing, why it matters, and how to reproduce it.
- **Monitor** nodes, chain state, mining, payouts, and ecosystem services.
- **Coordinate** releases with explicit evidence, review, and rollback plans.

## The ecosystem

| Network | What it is | Explore | Source |
| --- | --- | --- | --- |
| **TEXITcoin (TXC)** | Scrypt merged mining with the Omni token layer, including Send To Many bulk token transfers. | [TXC hub](https://core.honest.money/chains/txc) · [Build guide](https://texitcoin.org/build) | [texitcoin](https://github.com/blockchainmint1/texitcoin) |
| **Iskander (ISK)** | A Litecoin-style Scrypt merged-mined chain with Omni included and LWMA-1 difficulty adjustment. | [ISK hub](https://core.honest.money/chains/isk) | [iskandercoin](https://github.com/blockchainmint1/iskandercoin) |
| **ZeroChill (ZCU)** | An Ethereum-style chain secured by Scrypt merged mining, with certificate-free public peering. | [ZCU hub](https://core.honest.money/chains/zcu) · [Build guide](https://zerochill.com/build) | [hme-zcu-geth](https://github.com/blockchainmint1/hme-zcu-geth) |

## Tools we have built

| Tool | What it does | Open it |
| --- | --- | --- |
| **HME Core** | The public engineering home for ecosystem development, releases, and operations. | [core.honest.money](https://core.honest.money) |
| **Chain Hub** | One place for TXC, ISK, and ZCU network facts, documentation, upgrades, and release history. | [Chain hub](https://core.honest.money/chains) |
| **Node Spinner** | Generates personalized installation commands, configuration, service files, and monitoring setup for full nodes. | [Node setup](https://core.honest.money/setup) |
| **Network Monitor** | Tracks nodes, RPC services, block heights, peers, mining, payouts, and service health across the ecosystem. | [Live monitor](https://core.honest.money/monitor) |
| **Integration Guide** | Explains when apps should use a mempool, token explorer, or private node connection. | [Developer guide](https://core.honest.money/chains/integration) |
| **Patch Library** | Publishes reviewed consensus patches, reproducible tests, and supporting release documentation. | [`public/patches`](public/patches) |

## Start here

- **New to the ecosystem:** read the [chain overview](https://core.honest.money/chains).
- **Building an app:** follow [How Apps Talk to the Network](https://core.honest.money/chains/integration).
- **Running a node:** use the [Node Spinner](https://core.honest.money/setup) or the [ZCU public node guide](public/zcu/README.md).
- **Reviewing TXC tokens:** see the [Send To Many documentation](https://core.honest.money/chains/txc/send-to-many).
- **Checking operations:** open the [network monitor](https://core.honest.money/monitor) and the [current roadmap](roadmap.md).
- **Reviewing a release:** browse the [release runbooks and evidence](docs/releases).

## Inside this repository

```text
hme-core/
├── src/                 # HME Core website, monitoring views, and server logic
├── public/
│   ├── patches/         # Consensus patches and regression tests
│   ├── install/         # Node, release, rehearsal, and maintenance scripts
│   └── zcu/             # Public ZCU node guide, genesis, and peer files
├── docs/
│   └── releases/        # Release runbooks, review evidence, and rollout records
├── drizzle/             # Database schema and migrations
└── roadmap.md           # Current engineering and operations queue
```

## Local development

This project uses **React 19**, **TanStack Start**, **Tailwind CSS**, and **Bun**.

```bash
# Install dependencies
bun install

# Start the development server
bun run dev

# Create a production build
bun run build

# Run the test suite
bunx vitest run
```

Clone this repository first, then run those commands from its root directory. The application uses Lovable Cloud for its backend; local development needs the project's normal environment configuration.

## Contributing

Good contributions make the networks easier to understand, test, operate, or recover.

1. **Start with the problem.** Check the [roadmap](roadmap.md) and existing documentation before choosing an approach.
2. **Keep changes reviewable.** Separate protocol work, application changes, and operational runbooks instead of mixing them together.
3. **Test the rules that matter.** Add regression coverage for consensus, release verification, installation, and monitoring behavior.
4. **Publish the evidence.** Link to the exact patch, test result, checksum, or review record that supports a claim.
5. **Preserve rollback paths.** A release is not complete until its failure behavior and recovery procedure are clear.

## Security and release discipline

- Consensus changes ship as reviewed patches in [`public/patches`](public/patches), not as unreviewed edits to a chain's upstream repository.
- Proposed activation heights remain disabled placeholders until they are explicitly approved and announced.
- Public releases never include mining-capable private builds.
- Release installers verify trusted checksums before unpacking.
- Credentials, node passwords, private keys, and service secrets never belong in this repository.
- Historical documents describe what was true when they were written; current status belongs on the relevant chain page and in current release records.

## Ecosystem links

[Honest Money](https://honest.money) · [HME Core](https://core.honest.money) · [TEXITcoin](https://texitcoin.org/build) · [ZeroChill](https://zerochill.com/build) · [Manifesto](https://core.honest.money/manifesto)

---

<div align="center">

**Part of the [Honest Money ecosystem](https://honest.money).**

[Terms](https://core.honest.money/terms) · [Privacy](https://core.honest.money/privacy) · [Manifesto](https://core.honest.money/manifesto)

Built with [Lovable](https://lovable.dev) and maintained by the Honest Money contributors.

</div>
