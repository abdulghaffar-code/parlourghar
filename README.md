## 🛠️ Tech Stack

### Frontend
- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript**
- **Tailwind CSS v4** — styling
- **Zustand** — client state (with `persist` middleware for auth/onboarding drafts)
- **TanStack Query v5** — server state / data fetching & caching
- **Axios** — API client (httpOnly-cookie based auth)
- **React Hook Form + Zod** — forms & validation
- **Radix UI** — Dialog, Select, Checkbox, Tabs, Switch, Toast, Label, Separator primitives
- **Lucide React** — icons
- **Framer Motion** — animations
- **Recharts** — admin dashboard charts
- **Mapbox GL JS** — interactive maps (tiles, markers, directions)
- **Socket.io Client** — real-time updates (live booking/notification status)

### Backend
- **Node.js + TypeScript** · **Express 5**
- **Prisma ORM 7** (via `@prisma/adapter-pg` driver adapter) — database access
- **PostgreSQL** — primary database
- **JWT (jsonwebtoken)** — auth, delivered as httpOnly access + refresh cookies
- **bcryptjs** — password hashing
- **Multer + Cloudinary** — image uploads & hosting
- **Zod** — request validation
- **Helmet, CORS, express-rate-limit** — security middleware
- **Pino / pino-http** — structured logging
- **Socket.io** — real-time server
- **Google Auth Library** — "Continue with Google" sign-in
- **Nodemailer / Resend** — transactional email

### Third-Party Services & Infrastructure
- **Vercel** — frontend hosting
- **DigitalOcean App Platform** — backend hosting
- **Neon** — managed PostgreSQL (production database)
- **Cloudinary** — image storage/CDN
- **Mapbox** — map tiles & driving directions
- **OpenStreetMap / Nominatim** — address search & reverse-geocoding (better Karachi-area coverage than Mapbox's own geocoder)
- **WaSenderAPI** — WhatsApp messaging (OTP verification, booking notifications, admin broadcasts)

---

# 💅 ParlourGhar — Beauty Salon Booking Platform

> **ParlourGhar** ek Pakistan (Karachi) based beauty parlour booking marketplace hai — Fresha/Booksy jaisa. Clients apne nazdeeki parlours map par dhundh kar online appointment book karte hain, parlour owners apna salon manage karte hain, aur admin poori platform ko control karta hai.

Yeh project **do hisson** par chalta hai:

| Part | Tech | Port |
|------|------|------|
| **Frontend** | Next.js 15 (single unified app) | `3000` |
| **Backend** | Node.js + Express + Prisma REST API | `3004` |
| **Database** | PostgreSQL | `5432` |

> ⚠️ **Note:** Ek hi Next.js app ke andar teenon roles (Client, Parlour Owner, Admin) ke saare pages hain — alag-alag apps nahi. Role ke hisaab se routing/access control hota hai.

---

## 📁 Project Structure

```
parlourghar/
├── backend/                      # Express + Prisma REST API (Port 3004)
│   ├── src/
│   │   ├── modules/              # Feature modules (auth, salons, bookings, offers...)
│   │   ├── middleware/           # auth, roles, error handling
│   │   ├── common/               # async-handler, app-error
│   │   ├── lib/                  # Prisma client, JWT helpers
│   │   ├── app.ts                # Express app + route mounting
│   │   └── server.ts             # HTTP entry point
│   ├── prisma/schema.prisma      # PostgreSQL schema
│   ├── uploads/                  # Uploaded files (/uploads/*)
│   ├── seed-admin.ts             # Admin user seeder
│   └── seed-dummy-parlours.ts    # Dummy salon seeder
│
└── frontend/                     # Next.js 15 App Router (Port 3000)
    └── src/
        ├── app/
        │   ├── (main)/           # 👤 Client-facing pages
        │   ├── login/ register/ forgot-password/   # 🔐 Auth
        │   ├── parlour/          # 🏪 Parlour Owner dashboard
        │   └── admin/            # 🛡️ Admin panel
        ├── components/           # UI components (per feature)
        ├── hooks/                # React Query data hooks
        ├── store/               # Zustand stores (auth, booking, ui)
        ├── lib/                  # api-client, utils, mock-data
        └── types/                # Shared TypeScript types
```

---

## 🗺️ Pages / Routes (sab ek hi app mein)

### 👤 Client Side — `(main)/`
| Route | Kaam |
|-------|------|
| `/` | Home — hero, categories, featured parlours |
| `/find-parlour` | Salon search + filters (area, rating, female-only, parking, generator, price) |
| `/map` | **Interactive map** — location select, radius circle, nearby parlours, English/اردو label toggle |
| `/salon/[slug]` | Salon detail — services, reviews, gallery, working hours, booking |
| `/appointments` | Meri bookings (PENDING/CONFIRMED/COMPLETED/CANCELLED) |
| `/favorites` | Saved parlours |
| `/offers` | Discount deals + coupon codes (featured offer banner) |
| `/about` | About page |
| `/support` | Support ticket submit |

### 🔐 Auth
`/login` · `/register` · `/forgot-password` — JWT login/register, role ke hisaab se redirect.

### 🏪 Parlour Owner — `/parlour/`
| Route | Kaam |
|-------|------|
| `/parlour/dashboard` | Stats: earnings, bookings, rating, today's schedule |
| `/parlour/bookings` | Incoming bookings manage |
| `/parlour/services` | Services CRUD (add/edit/delete, pricing, promo) |
| `/parlour/offers` | **Offers/Deals CRUD** — create limited-time promotions |
| `/parlour/staff` | Staff/stylist roster |
| `/parlour/clients` | Client history |
| `/parlour/reviews` | Reviews + merchant reply |
| `/parlour/settings` | Salon settings, accepting-bookings toggle |
| `/parlour/onboarding/*` | Onboarding wizard: basic-info → verification → portfolio → working-hours → submitted |

### 🛡️ Admin Panel — `/admin/`
| Route | Kaam |
|-------|------|
| `/admin/dashboard` | Platform KPIs + charts |
| `/admin/parlour-approval` | Naye salon requests approve/reject |
| `/admin/parlour-registry` | Saare salons (ACTIVE/FLAGGED/SUSPENDED) |
| `/admin/clients` | Registered clients management |
| `/admin/financials` | Revenue, commissions, payouts |
| `/admin/audit-logs` | Action audit trail + broadcast messages |

---

## 🔌 Backend API (Port 3004)

Base URL: `http://localhost:3004`

### Public (no auth)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/auth/register` | New user registration |
| POST | `/auth/login` | Login → JWT (access + refresh) |
| POST | `/auth/refresh` | Refresh access token |
| GET | `/auth/me` | Current user |
| GET | `/salons` | Browse salons (filters + pagination) |
| GET | `/salons/featured` | Featured salons |
| GET | `/salons/:slug` | Salon detail |
| GET | `/offers` | Active offers |

### Client (CLIENT role)
`POST /bookings` · `GET /bookings/my` · `PATCH /bookings/:id/cancel` · `GET/POST/DELETE /favorites` · `POST /reviews` · `POST /support/*`

### Parlour Owner (SALON_OWNER role) — `/merchant-dashboard/*`
`GET /stats` · `GET /today-schedule` · `GET /clients` · `GET /bookings` · `GET/POST/PATCH/DELETE /services` · `GET/POST/PATCH/DELETE /offers` · `GET /reviews` · `PATCH /accepting-bookings`
Plus: `/onboarding/*`, `/staff/*`, `/payouts/*`, `/uploads/*`

### Admin (ADMIN / SUPER_ADMIN role) — `/admin/*`
`/admin/dashboard` · `/admin/approvals` · `/admin/salons` · `/admin/clients` · `/admin/financials` · `/admin/disputes` · `/admin/broadcasts`

---

## 🗄️ Database Models (PostgreSQL + Prisma)

`User` · `Salon` · `Service` · `Stylist` · `StaffSchedule` · `Booking` · `BookingService` · `Favorite` · `Review` · `Offer` · `SupportTicket` · `PayoutSettings` · `SalonPortfolioImage` · `SalonWorkingHours` · `PlatformAlert` · `Dispute` · `DisputeMessage` · `BroadcastMessage` · `AuditLogEntry`

**Roles:** `CLIENT` · `SALON_OWNER` · `ADMIN` · `SUPER_ADMIN`

---

## ⚙️ Environment Variables

### Backend — `backend/.env`
```env
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/parlourghar?schema=public"
JWT_ACCESS_SECRET="change-me"
JWT_REFRESH_SECRET="change-me"
JWT_EXCHANGE_SECRET="change-me"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
API_PORT=3004
API_URL="http://localhost:3004"
CORS_ORIGIN="http://localhost:3000"
```

### Frontend — `frontend/.env`
```env
NEXT_PUBLIC_API_URL="http://localhost:3004"
NEXT_PUBLIC_GOOGLE_MAPS_KEY=""
```

> Map OpenStreetMap tiles use karta hai — koi API key zaroori nahi.

---

## 🚀 Local Development Setup

### 1. Database + Backend
```bash
cd backend
npm install

# PostgreSQL database bana lein (parlourghar)
npx prisma migrate dev        # migrations
npm run db:generate           # Prisma client generate

npx tsx seed-admin.ts             # admin user seed
npx tsx seed-dummy-parlours.ts    # dummy salons (optional)

npm run dev                   # → http://localhost:3004
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                   # → http://localhost:3000
```

> ⚠️ **Port 3000 already in use?** Sirf ek `npm run dev` chalayein. Agar `EADDRINUSE` aaye to purana process band karein:
> ```powershell
> Get-NetTCPConnection -LocalPort 3000 -State Listen | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
> ```

---

## 📦 Scripts

**Backend** (`cd backend`)
```bash
npm run dev          # dev server (tsx watch)
npm run build        # compile → dist/
npm run start        # production build run
npm run db:generate  # prisma generate
npm run db:migrate   # prisma migrate dev
npm run type-check   # tsc --noEmit
```

**Frontend** (`cd frontend`)
```bash
npm run dev          # next dev (port 3000)
npm run build        # production build
npm run start        # production server
npm run lint         # next lint
npm run type-check   # tsc --noEmit
```

---

## 🔒 Security Features

- **JWT Auth** — access token (15 min) + refresh token (7 days), auto-refresh on 401
- **Password Hashing** — bcryptjs
- **Rate Limiting** — auth endpoints par limit
- **Helmet** — secure HTTP headers
- **CORS** — whitelist origins only
- **Zod Validation** — API request bodies validated
- **Role-based Guards** — har protected route par `requireAuth` + `requireRoles(...)`
- **Audit Logs** — admin actions ka tamper-proof trail

---

## ✨ Notable Features

- 🗺️ **Interactive Map** (Leaflet) — area select ya "Use My Location", search radius circle, nearest-first parlour list, aur **English ⇄ اردو** map label toggle.
- 🏪 **Parlour Self-Service** — owners apni services aur **offers/deals** khud create/edit/delete kar sakte hain.
- 🖼️ **Smart Image Fallbacks** — jin salons ne cover photo upload nahi ki, unke liye consistent stock image dikhti hai.
- 📊 **Admin Dashboard** — Recharts se KPIs aur analytics.
- 🔄 **Mock Data Fallback** — backend down ho to `lib/mock-data.ts` se UI phir bhi render hoti hai (development ke liye).

---

*Last Updated: July 2026 — Architecture: single Next.js frontend (3000) + Express/Prisma backend (3004).*
