# Comprehensive Performance Optimization Plan for ParlourGhar

This prompt is designed to instruct an AI assistant or a developer to systematically resolve the performance bottlenecks identified in the ParlourGhar web application. 

**Instructions for the AI:** Execute the following tasks sequentially, ensuring each is fully implemented and tested before moving to the next.

## Phase 1: Frontend - Server Components & Core Bundle Optimization (Priority: P1)
**Goal:** Drastically reduce initial load time by leveraging Server Components and reducing bundle size.

1. **Migrate Public Pages to React Server Components (RSC):**
   - **Target Files:** `frontend/src/app/(main)/salon/[slug]/page.tsx`, `frontend/src/app/(main)/find-parlour/page.tsx`, `frontend/src/app/(main)/map/page.tsx`
   - **Action:** Remove `"use client"` where not strictly necessary for interactivity. Move data fetching (currently using React Query) to server-side `fetch` or direct DB calls in the Next.js Server Components. Pass the initial data to client components only when interactivity is required.

2. **Optimize `FloatingParticles.tsx` (CPU/GPU Drain):**
   - **Target File:** `frontend/src/components/three/FloatingParticles.tsx`
   - **Action:** 
     - Reduce default particle `count` from 80 to 20-30.
     - Implement `IntersectionObserver` to pause `requestAnimationFrame` when the canvas is out of the viewport.
     - Add a `visibilitychange` event listener to pause the animation when the browser tab is not active.
     - Consider rendering a static fallback or simplified CSS animation on mobile devices.

3. **Lazy Load Heavy Dependencies:**
   - **Action:** Use `next/dynamic` to lazy load heavy components that use libraries like `recharts` (used in dashboards) and `socket.io-client`. 
   - **Note:** Ensure Leaflet CSS and assets are locally hosted rather than fetching from unpkg.com CDN during runtime to avoid network blocking.

## Phase 2: Backend & Database - Query Optimization & Indexing (Priority: P1/P2)
**Goal:** Prevent database timeouts and excessive latency by optimizing heavy queries and adding necessary indexes.

1. **Optimize `schema.prisma` Indexes:**
   - **Target File:** `backend/prisma/schema.prisma`
   - **Action:**
     - The `findAll` query uses `where.area = { contains, mode: "insensitive" }` which triggers a full table scan. Add a GiST or GIN index for the `area` field (using PostgreSQL `pg_trgm` extension) to speed up these queries.
     - Add a composite index on `lat` and `lng` for the `Salon` model.

2. **Rewrite `findNearby` and `findAll` Queries:**
   - **Target File:** `backend/src/modules/salons/salons.service.ts`
   - **Action:**
     - **`findNearby`:** Instead of running the Haversine formula on the entire table, implement a bounding-box filter first (calculate min/max lat/lng based on the radius) to leverage the DB index, and *then* compute the exact distance.
     - **`findAll` (Map markers):** Implement clustering for map markers or apply proper pagination/limits instead of loading the entire `salons` table at once.
     - **Admin Dashboard:** Optimize the `weekly-velocity` queries (currently running 30 separate COUNT queries) into a single aggregated query using `date_trunc('day', createdAt) + GROUP BY`.

3. **Cache Auth Middleware Database Lookup:**
   - **Target File:** `backend/src/middleware/auth.middleware.ts`
   - **Action:** The middleware currently runs `prisma.user.findUnique()` on every authenticated request to check if the user is suspended. 
     - Move the `isSuspended` status into the JWT payload, OR
     - Implement an in-memory cache (like Redis) with a short TTL (e.g., 5-10 minutes) to cache user suspension statuses, avoiding a DB round-trip for every API call.

## Phase 3: Network & React Query Configuration (Priority: P2)
**Goal:** Reduce redundant API calls and optimize data freshness.

1. **Tune TanStack Query Defaults:**
   - **Target File:** `frontend/src/app/providers.tsx`
   - **Action:** 
     - Set `refetchOnWindowFocus: false` globally to prevent mass re-fetching when users switch tabs.
     - Set `refetchOnMount: false` for mostly static data (like list of salons or areas).
     - Increase `staleTime` from `60 * 1000` (1 min) to `2 * 60 * 1000` or `5 * 60 * 1000` (2-5 mins) for general read queries.

2. **Implement Backend Caching Headers:**
   - **Target Files:** Backend Routes (e.g., `salons.routes.ts`)
   - **Action:** Add `Cache-Control` headers (e.g., `Cache-Control: public, max-age=300`) to public GET endpoints like `/salons/featured`, `/salons/offers`, and `/salons/all` to allow browser and CDN caching.
   - **Storage:** Configure CDN (e.g. Cloudflare) for uploaded assets instead of serving them via `express.static` without `maxAge`.

## Phase 4: UI/UX & Asset Optimization (Priority: P3)
**Goal:** Polish the final bits of load time related to static assets.

1. **Font Optimization:**
   - **Action:** Ensure the Inter font (or any other primary font) is only loading 2-3 specific weights (e.g., 400, 500, 700) instead of the entire range (300-800) to save bandwidth.

2. **Image Optimization:**
   - **Action:** Remove `via.placeholder.com` from the Next config allowlist if present. Ensure `next/image` is used consistently with appropriate `sizes` attributes so mobile devices don't download full unoptimized desktop-sized images. Lazy load images in the gallery.
