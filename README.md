# TrustTravel

**Blockchain-Powered Trust Infrastructure for Tourism**

---

| Field | Value |
|---|---|
| **Project Name** | TrustTravel |
| **SIH Problem Statement** | 26204 |
| **Team** | Visionaires |
| **Theme** | Travel & Tourism |
| **Category** | Software |
| **Event** | Smart India Hackathon 2026 |

---

## Project Objective

TrustTravel is a tourism trust infrastructure that connects travelers with tourism stakeholders — airlines, hotels, insurers, and tourism authorities — through a permissioned blockchain network, smart-contract automation, and digital traveler identity.

The system aims to provide:

- Secure, verifiable travel bookings
- Immutable blockchain-anchored travel event records
- Digital traveler identity with privacy-preserving verification
- Automated travel insurance claims and refunds via smart contracts
- Real-time baggage tracking across transit checkpoints
- Transparent, auditable travel history for all parties

---

## Current Development Phase

**Phase 1 — Foundation**

- [x] Project scaffolding (React + TypeScript + Vite)
- [x] Strict TypeScript configuration
- [x] ESLint configuration
- [x] Tailwind CSS setup
- [x] Application shell with responsive navigation
- [x] Professional dashboard / landing page
- [x] Architecture directory structure
- [x] Documentation

---

## Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 | UI component library |
| TypeScript (strict) | Type-safe development |
| Vite | Build tooling and dev server |
| Tailwind CSS | Utility-first styling |
| Lucide React | Professional icon set |

### Planned (Future Phases)
| Technology | Purpose |
|---|---|
| Node.js / Express or Fastify | Backend API |
| PostgreSQL | Relational database |
| Hyperledger Fabric or Ethereum | Permissioned blockchain |
| Solidity / Chaincode | Smart contracts |
| IPFS | Decentralised document storage |

---

## Project Structure

```
src/
├── components/       # Shared UI components
├── pages/            # Page-level components
├── layouts/          # Layout wrappers (AppShell)
├── features/         # Feature-sliced modules (Phase 3+)
├── services/         # API and blockchain service clients (Phase 7+)
├── hooks/            # Custom React hooks (Phase 2+)
├── lib/              # Utilities and adapters (Phase 2+)
├── types/            # TypeScript type definitions
└── utils/            # Pure utility functions (Phase 2+)
```

---

## How to Run

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Install dependencies

```bash
npm install
```

### Start development server

```bash
npm run dev
```

The application will be available at **http://localhost:5173**

### Type checking

```bash
npm run typecheck
```

### Lint

```bash
npm run lint
```

### Production build

```bash
npm run build
```

---

## Roadmap

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the full phased development plan.

---

*TrustTravel · Team Visionaires · SIH 2026*
