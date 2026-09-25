# TrustTravel

TrustTravel is a travel trust and operations prototype. It connects persisted traveler profiles and flight or hotel bookings with baggage events, simulated travel disruptions, prototype insurance claims and refunds, notifications, and an auditable ledger view.

The application is intended for product demonstration and further engineering. Flight and hotel catalogs are demo data. Disruptions, compensation eligibility, and refunds are simulations; they do not contact airlines, hotels, insurers, airports, or payment providers.

## Architecture

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, and Lucide icons.
- **Backend:** Express 5 and TypeScript, in `server/`.
- **Database:** SQLite accessed with Prisma 7 and the `better-sqlite3` adapter. The database URL is configured with `DATABASE_URL` in the server environment.
- **Ledger:** TrustTravel writes application events into a database-backed hash-linked prototype ledger. It is not a decentralized blockchain, public network, or multi-node consensus system.
- **Navigation:** The frontend uses in-memory page selection in `src/App.tsx`; there is no client-side router.

## Current modules

- Traveler records with create, edit, search, and verification status.
- Flight and hotel demo catalogs with persisted bookings.
- Booking status, baggage records, and simulated baggage and travel events.
- Prototype digital identity and trust profiles based on TrustTravel records; these are not government-issued identities.
- Blockchain Explorer for blocks, transactions, and linked records in the prototype ledger.
- Prototype compensation eligibility, claims, and refund workflow.
- Persisted notifications with unread counts and read state.
- API-backed dashboard and system status.

## API overview

The Express API is mounted at `/api`. Important route groups include:

- `GET /health` and `GET /trust/status`
- `/travelers` for traveler records
- `/bookings` for bookings and status updates
- `/baggage` and `/travel-events` for baggage and simulated travel events
- `/insurance/rules`, `/insurance/evaluate`, and `/insurance/claims`
- `/notifications`, `/notifications/unread-count`, and notification read actions
- `/blockchain/blocks` and `/blockchain/transactions`

Public API responses use TrustTravel public identifiers (such as `travelerId`, `bookingId`, `tagId`, `eventId`, `claimId`, and `notificationId`) rather than Prisma's internal primary keys.

## Local development

### Requirements

- Node.js 18 or later
- npm 9 or later

Install dependencies in both project roots:

```bash
npm install
npm --prefix server install
```

Set `DATABASE_URL` for the server. For a local SQLite file, use a SQLite URL such as `file:./dev.db` in the server environment. Prisma configuration is in `server/prisma7.config.ts`.

Apply committed migrations and generate the Prisma client from the `server` directory:

```bash
cd server
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
```

Run the API and frontend in separate terminals:

```bash
cd server
npm run dev
```

```bash
npm run dev
```

The Vite app runs at `http://localhost:5173`; the API listens on port `4000`. The frontend uses `VITE_API_URL` when configured, otherwise it targets `http://localhost:4000/api` in development and `/api` in production.

## Quality checks

Run from the repository root unless noted:

```bash
npm run typecheck
npm run lint
npm run build
```

Run the backend build and Prisma checks from `server/`:

```bash
npm run build
npx prisma validate --config prisma7.config.ts
npx prisma migrate status --config prisma7.config.ts
```

## Prototype limitations and production work

- Authentication and authorization are not implemented. A production deployment needs identity, role-based access, and ownership enforcement.
- Flight and hotel search uses local demo catalogs, not live provider inventory or pricing.
- Baggage and disruption records are created by TrustTravel simulations, not airline or airport systems.
- Compensation rules are TrustTravel prototype rules, not insurer policy or a coverage promise.
- Prototype refunds update TrustTravel records; they do not settle payments or move money.
- Digital identity is a TrustTravel profile, not a government-issued credential or identity verification service.
- Ledger hashes provide an application audit trail; they do not provide decentralized consensus, independent validation, or production blockchain guarantees.
- Production engineering would require provider integrations, payment and insurer integrations, a production identity system, operational monitoring, security review, and a separately designed ledger strategy.

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the existing roadmap; this README describes implemented prototype behavior rather than a delivery commitment.
