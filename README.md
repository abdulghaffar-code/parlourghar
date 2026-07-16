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
│   └── web/              # Single Next.js app: public site + all 3 roles (port 3000)
├── backend/              # Express REST API + Prisma schema (port 3004)
├── packages/
│   ├── shared-types/     # TypeScript interfaces shared across apps
│   ├── ui/               # (reserved for a shared component library)
│   └── config/           # (reserved for shared tooling config)
├── turbo.json
└── package.json
```

## App (`frontend/web`, `:3000`)

One Next.js app serves the whole platform, with role-based sections gated by `useRequireRole()` (a client-side Zustand-hydration + role check, same pattern for every guarded route group):

- **Public + `CLIENT`** — homepage, salon search & filters, salon detail + booking flow, appointments, favorites, offers, support, about. No prefix (e.g. `/find-parlour`, `/appointments`).
- **`/login`, `/register`, `/forgot-password`** — shared by all roles. Login/register call the backend directly and write into one `useAuthStore`; the post-auth destination is resolved by `lib/role-redirect.ts` based on the returned role (and, for `SALON_OWNER`, onboarding status).
- **`/parlour/*`** (`SALON_OWNER`) — merchant dashboard shell (bookings, clients, services, staff, reviews, settings) plus a 5-step onboarding wizard (`/parlour/onboarding/*`) with its own guarded shell.
- **`/admin/*`** (`ADMIN` / `SUPER_ADMIN`) — platform dashboard, salon registry & approvals queue, client management, financials/commissions, dispute resolution, audit logs, broadcast messaging.

Being one origin means there's no cross-app token hand-off — a prior 4-app version of this platform (`auth-web`/`client-web`/`parlour-web`/`admin-web` on separate ports) used a short-lived exchange-token redirect through `/auth/callback` to bridge origins; that's gone now that everything shares one session.

### `backend` — API (`:3004`)
Express REST API backing the app.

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

Each app has an `.env.example` — copy it to `.env` and fill in values:

```bash
cp backend/.env.example backend/.env
cp frontend/web/.env.example frontend/web/.env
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

This starts both workspaces in parallel via Turborepo:

| App | URL |
|---|---|
| web | http://localhost:3000 |
| api | http://localhost:3004 |

> If `turbo` crashes with an illegal-instruction error on older CPUs (pre-Haswell, no AVX2), the repo pins `turbo@1.x`, which doesn't require it. If you still hit issues, run `npm run dev` inside `frontend/web/` and `backend/` separately.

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

Phase 1+ scaffolding complete: one unified Next.js app covering the public site and all 3 roles, backed by the Express API. Some pages still fall back to mock data (`src/lib/mock-data.ts`) when the corresponding API call errors, pending full backend wiring.
