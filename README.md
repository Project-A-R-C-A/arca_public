# 🛡️ Arca

> Programmable budgets on Stellar. Public and cooperation money can only be paid to authorized suppliers, from the right budget line and within its deadline. **The contract checks every payment before it happens.**

[![CI](https://github.com/Project-A-R-C-A/arca_public/actions/workflows/ci.yml/badge.svg)](https://github.com/Project-A-R-C-A/arca_public/actions/workflows/ci.yml)
[![Stellar](https://img.shields.io/badge/Stellar-Soroban-black)](https://developers.stellar.org/docs/build/smart-contracts/overview)
[![Rust](https://img.shields.io/badge/Rust-soroban--sdk%2026-orange)](https://www.rust-lang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Built for the **Pura Vida Hackathon 2026** (Oppia Labs × Stellar × BAF).

---

## 🎯 Overview

When a fund, a cooperation agency or a foundation gives money for a specific purpose, it stops seeing it once it is transferred. It learns how it was spent months later, from a report, and audits only check samples after the money is gone.

Arca puts the budget in a Soroban smart contract:

- **Funders** create a budget split into lines and approve it
- **Institutions** request payments to suppliers against a line
- **Reviewers** approve or reject each request, helped by a risk score
- **The contract** pays the supplier directly with a Stellar asset, only if every rule passes
- **Anyone** can follow each payment on a public explorer and on stellar.expert

The contract rejects payments to unauthorized suppliers, over the line balance, after the deadline or with an invoice that was already used.

**Testnet contract:** [`CBG2TVSV…VDGR`](https://stellar.expert/explorer/testnet/contract/CBG2TVSVPHTXSNJBLNPVZFEBBDHBDXKLKTGJMVHQKIT5ZXWCSJZ2VDGR)

---

## 🔄 How a payment works

```
1. Request          2. Contract check          3. Approval             4. Payment
supplier, line,  →  balance, supplier,     →  risk score and       →  straight to
amount              invoice, deadline         reviewer signature      the supplier
```

Contract flow: `register_actor` → `create_budget` → `approve_budget` → `request_expense` → `review_expense` → `execute_expense` → `confirm_delivery` → `close_budget` (plus `cancel_expense`, `set_admin`, `upgrade`, `extend_budget_ttl`, and `extend_expense_ttl`).

---

## 🛠️ Tech Stack

### Smart contract

- **Language**: Rust
- **SDK**: soroban-sdk 26
- **Network**: Stellar Testnet
- **Tests**: 34 unit tests with the Soroban test utilities

### Web

- **Framework**: Next.js 16 with App Router, React 19
- **Language**: TypeScript
- **Styling**: TailwindCSS 4, Motion
- **Auth & i18n**: Auth.js (Credentials + bcrypt) and ES/EN locale switcher
- **Stellar**: `@stellar/stellar-sdk` 17 against Stellar RPC
- **Database**: PostgreSQL, optional, for the event indexer and user accounts

### Risk score

- Explainable base rules in TypeScript today (`apps/web/src/lib/risk.ts`)
- Reference HTTP service in `services/risk-engine/server.mjs` (`POST /score` + `GET /health`); configurable through `RISK_ENGINE_URL`, with automatic fallback to base rules if unavailable

### Tooling

- **CI**: GitHub Actions runs the contract tests, the wasm build, web unit tests (`pnpm test`), type checks and the web build on every PR
- **Package managers**: Cargo and pnpm
- **CLI**: [Stellar CLI](https://developers.stellar.org/docs/tools/cli)

---

## 📁 Project Structure

```
arca_public/
├── contracts/aerarium/      # Soroban contract: actors, budgets, expenses and payments
├── apps/web/                # Next.js app for every role, Auth.js accounts and public explorer
├── services/risk-engine/    # Reference HTTP scoring service (POST /score, GET /health)
├── scripts/                 # Testnet deployment and demo data
├── deployments/             # Public IDs of the current deployment
└── docs/                    # Idea, MVP, team, tasks and infrastructure
```

The code still uses the project's former name, `aerarium`, for the contract crate, the wasm and some variables.

---

## 🚀 Getting Started

### Prerequisites

- **Rust** with the `wasm32v1-none` target
- **Stellar CLI**
- **Node.js** 22 and **pnpm** 10
- **Docker**, only if you want a local Postgres for the indexer

### Contract

```bash
cargo test                # run the contract tests
stellar contract build    # builds target/wasm32v1-none/release/aerarium.wasm
```

### Web

```bash
cd apps/web
cp .env.example .env.local
pnpm install
pnpm test                 # run Node unit tests
pnpm dev
```

For role-scoped login and the Postgres event indexer:

```bash
cd apps/web
pnpm db:migrate
SEED_USERS_PASSWORD='...' pnpm db:seed-users
```

`scripts/deploy-testnet.sh` can also generate `apps/web/.env.local` for Testnet:

```bash
./scripts/deploy-testnet.sh
```

It creates the accounts, a test CRC asset, a **new** contract and demo data. Tell the team before running it.

### Reference Risk Engine

```bash
node --test services/risk-engine/server.test.mjs
node services/risk-engine/server.mjs   # listens on PORT (default 8081)
```

### Environment variables

See [`apps/web/.env.example`](apps/web/.env.example) for the full template:

| Variable | Purpose |
|---|---|
| `CONTRALORIA_SECRET` | Testnet key of the reviewer, the contract admin |
| `MUNI_SECRET` / `ONG_SECRET` | Testnet keys of the two institutions |
| `AUTORIDAD_SECRET` / `COOPERACION_SECRET` | Testnet keys of the two funders |
| `EMISOR_SECRET` | Issuer of the test CRC asset |
| `DATABASE_URL` | Postgres for the event indexer and Auth.js accounts; empty disables login and reads events from RPC |
| `AUTH_SECRET` | Auth.js session encryption secret (`openssl rand -base64 32`) |
| `SEED_USERS_PASSWORD` | Password used once by `pnpm db:seed-users` (`*@arca.demo`) |
| `CRON_SECRET` | Optional. Protects `GET /api/indexer` |
| `RISK_ENGINE_URL` | Optional. AI risk engine; empty falls back to base rules |

These are demo keys for Testnet only. Signing from each user's own wallet is on the roadmap.

---

## 📱 Web routes

- `/` - Landing page (with 30-second demo video)
- `/demo` - One-feature demo: the check before payment
- `/panel` - Overview
- `/login` / `/signup` - Auth.js Credentials login and pending account signup
- `/financiador/[slug]` - Funder: create and approve budgets
- `/ejecutor/[slug]` - Institution: request and execute payments
- `/fiscalizador` - Reviewer: approve or reject with the risk score (`/actores`, `/presupuestos`)
- `/proveedor` - Suppliers and the payments they received
- `/explorar` - Public explorer, with each fund's timeline
- `/verificar` - Check an invoice against the hash saved with the payment
- `/reportes` - Reports and CSV export
- `/api/health` - Public deployment and service configuration status
- `/api/indexer` - Copies contract events to Postgres, for a cron job
- `/api/auth/[...nextauth]` - Auth.js session handler

---

## 🗺️ Roadmap

- Multi-signature approvals checked by the contract
- Wallet signing for every role through Stellar Wallets Kit
- A scheduled job that extends the TTL of on-chain records
- Indexer running in production against a permanent database
- Risk score built on SICOP public procurement data, with a plain-language explanation
- Internal security review with Scout and fuzz tests

---

## 📖 Documentation

- [The idea, the problem and the clients](docs/IDEA.md)
- [Hackathon MVP](docs/MVP.md)
- [Infrastructure and stack](docs/INFRAESTRUCTURA.md)
- [Team](docs/EQUIPO.md) and [tasks](docs/tareas/)
- [Contributing](docs/CONTRIBUTING.md)
- [Context for AI agents](AGENTS.md)

Internal docs are written in Spanish.

---

## 📄 License

[MIT](LICENSE)
