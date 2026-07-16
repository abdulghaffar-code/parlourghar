# ParlourGhar

**ParlourGhar** is a Karachi-based beauty parlour & salon booking marketplace — a Fresha/Booksy-style platform connecting customers with beauty salons, with dedicated panels for salon owners and platform administrators.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | [Next.js 15](https://nextjs.org/) (App Router), React 19, TypeScript |
| Styling | Tailwind CSS, shadcn/ui, Radix UI primitives |
| Client state | Zustand (auth, booking, onboarding, UI stores) |
| Server state / data fetching | TanStack Query (React Query) |
| Forms & validation | React Hook Form + Zod |
| Backend framework | Node.js + [Express](https://expressjs.com/) (TypeScript), modular REST architecture |
| Database | PostgreSQL + [Prisma ORM](https://www.prisma.io/) (singleton client) |
| Authentication | JWT (15m access / 7d refresh), bcrypt password hashing, role-based middleware |
| Validation | [Zod](https://zod.dev/) |
| Hardening | helmet, compression, rate limiting on `/auth/*`, pino structured logging |
| Monorepo tooling | [Turborepo](https://turbo.build/) + npm workspaces |
| Icons | lucide-react |

## Monorepo Structure

This is an npm-workspaces monorepo orchestrated by Turborepo:

```
parlourghar/
├── frontend/
│   ├── auth-web/        # Shared login / register / admin-login gateway (port 3000)
│   ├── client-web/      # Customer-facing booking site (port 3001)
│   ├── parlour-web/     # Salon owner / merchant dashboard + onboarding wizard (port 3002)
│   └── admin-web/       # Platform admin "Control Room" (port 3003)
├── backend/             # Express REST API + Prisma schema (port 3004)
├── packages/
│   ├── shared-types/    # TypeScript interfaces shared across apps
│   ├── ui/              # (reserved for a shared component library)
│   └── config/          # (reserved for shared tooling config)
├── turbo.json
└── package.json
```

## Apps

### `auth-web` — Shared Authentication Gateway (`:3000`)
The single login/register experience for the whole platform. Customers and salon owners share a tabbed login/register flow; admins use a separate, unlisted `/admin-login`. After authenticating, it redirects the user to the correct app based on their role:
- `CLIENT` → client-web
- `SALON_OWNER` → parlour-web (onboarding if incomplete, dashboard if approved)
- `ADMIN` / `SUPER_ADMIN` → admin-web

The cross-app session hand-off is controlled by an `AUTH_STRATEGY` env var: `token-exchange` (dev, different ports — a short-lived one-time token is passed via a `/auth/callback` redirect) or `shared-cookie` (prod, subdomains of one root domain — a single httpOnly cookie scoped to `Domain=.yourdomain.com`).

### `client-web` — Customer Site (`:3001`)
Homepage, salon search & filters, salon detail + booking flow, appointments, favorites, offers, support, about.

### `parlour-web` — Merchant / Salon Owner Panel (`:3002`)
Multi-step salon onboarding wizard (basic info → portfolio → verification → working hours), plus a dashboard for bookings, clients, services, staff scheduling, reviews, and payout settings.

### `admin-web` — Admin Control Room (`:3003`)
Platform-wide dashboard, salon registry & approvals queue, client management, financials/commissions, dispute resolution, audit logs, and broadcast messaging.

### `backend` — API (`:3004`)
Express REST API backing all four frontends.

**Modules:** `auth`, `salons`, `bookings`, `favorites`, `reviews`, `offers`, `support`, `onboarding`, `uploads`, `merchant-dashboard`, `staff`, `payouts`, `admin-dashboard`, `admin-salons`, `admin-clients`, `admin-financials`, `approvals`, `disputes`, `broadcasts`.

## Data Model (Prisma / PostgreSQL)

Core entities: `User` (roles: `CLIENT` | `SALON_OWNER` | `ADMIN` | `SUPER_ADMIN`), `Salon` (with onboarding status, commission rate, working hours, portfolio images), `Service`, `Stylist`, `Booking`, `Review`, `Favorite`, `Offer`, `SupportTicket`, `PayoutSettings`, `Dispute`, `BroadcastMessage`, `AuditLogEntry`.

## Getting Started

### Prerequisites
- Node.js ≥ 20
- PostgreSQL running locally (or update `DATABASE_URL`)

### Install

```bash
npm install
```

### Environment variables

Each app has an `.env.example` — copy it to `.env` / `.env.local` and fill in values:

```bash
cp backend/.env.example backend/.env
cp frontend/auth-web/.env.example frontend/auth-web/.env.local
cp frontend/client-web/.env.example frontend/client-web/.env
cp frontend/parlour-web/.env.example frontend/parlour-web/.env.local
cp frontend/admin-web/.env.example frontend/admin-web/.env.local
```

Then set up the database:

```bash
cd backend
npx prisma generate
npx prisma migrate dev
```

### Run everything

```bash
npm run dev
```

This starts all 5 workspaces in parallel via Turborepo:

| App | URL |
|---|---|
| auth-web | http://localhost:3000 |
| client-web | http://localhost:3001 |
| parlour-web | http://localhost:3002 |
| admin-web | http://localhost:3003 |
| api | http://localhost:3004 |

> If `turbo` crashes with an illegal-instruction error on older CPUs (pre-Haswell, no AVX2), the repo pins `turbo@1.x`, which doesn't require it. If you still hit issues, apps can be run individually with `npm run dev` inside each `frontend/*` directory or `backend/`.

### Other scripts

```bash
npm run build         # production build, all apps
npm run lint          # lint, all apps
npm run type-check    # tsc --noEmit, all apps
npm run db:generate   # prisma generate
npm run db:migrate    # prisma migrate dev
npm run db:studio     # Prisma Studio GUI
```

## Brand

- Primary — Deep purple `#7C3AED`
- Accent — Magenta `#C2185B`
- Font — Inter

## Project Status

Phase 1+ scaffolding complete across all 4 frontend apps and the API, with a shared cross-app authentication gateway (`auth-web`). Some pages still fall back to mock data (`src/lib/mock-data.ts`) when the corresponding API call errors, pending full backend wiring.
