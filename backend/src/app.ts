import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import { authRouter } from "./modules/auth/auth.routes";
import { salonsRouter } from "./modules/salons/salons.routes";
import { offersRouter } from "./modules/offers/offers.routes";
import { blogRouter } from "./modules/blog/blog.routes";
import { bookingsRouter } from "./modules/bookings/bookings.routes";
import { favoritesRouter } from "./modules/favorites/favorites.routes";
import { reviewsRouter } from "./modules/reviews/reviews.routes";
import { supportRouter } from "./modules/support/support.routes";
import { uploadsRouter } from "./modules/uploads/uploads.routes";
import { onboardingRouter } from "./modules/onboarding/onboarding.routes";
import { merchantDashboardRouter } from "./modules/merchant-dashboard/merchant-dashboard.routes";
import { staffRouter } from "./modules/staff/staff.routes";
import { payoutsRouter } from "./modules/payouts/payouts.routes";
import { adminDashboardRouter } from "./modules/admin-dashboard/admin-dashboard.routes";
import { broadcastsRouter } from "./modules/broadcasts/broadcasts.routes";
import { approvalsRouter } from "./modules/approvals/approvals.routes";
import { adminSalonsRouter } from "./modules/admin-salons/admin-salons.routes";
import { adminClientsRouter } from "./modules/admin-clients/admin-clients.routes";
import { adminReviewsRouter } from "./modules/admin-reviews/admin-reviews.routes";
import { adminNotificationsRouter } from "./modules/admin-notifications/admin-notifications.routes";
import { adminSettingsRouter } from "./modules/admin-settings/admin-settings.routes";
import { adminBlogRouter } from "./modules/admin-blog/admin-blog.routes";
import { directionsRouter } from "./modules/directions/directions.routes";
import { geocodeRouter } from "./modules/geocode/geocode.routes";
import { notificationsRouter } from "./modules/notifications/notifications.routes";
import { notFoundMiddleware } from "./middleware/not-found.middleware";
import { errorMiddleware } from "./middleware/error.middleware";

export const app = express();

// Render/DigitalOcean/Vercel all terminate TLS and proxy requests through
// their own edge (Cloudflare, in DO's case) before they reach us, so
// req.ip is the proxy's address unless we trust X-Forwarded-For. Without
// this, express-rate-limit can't tell users apart — everyone shares one
// bucket — and it logs an ERR_ERL_UNEXPECTED_X_FORWARDED_FOR warning.
app.set("trust proxy", true);

app.use(helmet());

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
  : ["http://localhost:3000"];
app.use(cors({ origin: corsOrigins, credentials: true }));

app.use(compression());
app.use(express.json());
app.use(pinoHttp());

// Serve uploaded files at /uploads/*
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

const authRateLimit = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
app.use("/auth", authRateLimit, authRouter);
app.use("/salons", salonsRouter);
app.use("/offers", offersRouter);
app.use("/blog", blogRouter);
app.use("/bookings", bookingsRouter);
app.use("/favorites", favoritesRouter);
app.use("/notifications", notificationsRouter);
app.use("/reviews", reviewsRouter);
app.use("/support", supportRouter);
app.use("/uploads", uploadsRouter);
app.use("/onboarding", onboardingRouter);
app.use("/merchant-dashboard", merchantDashboardRouter);
app.use("/staff", staffRouter);
app.use("/payouts", payoutsRouter);
app.use("/admin/dashboard", adminDashboardRouter);
app.use("/admin/broadcasts", broadcastsRouter);
app.use("/admin/approvals", approvalsRouter);
app.use("/admin/salons", adminSalonsRouter);
app.use("/admin/clients", adminClientsRouter);
app.use("/admin/reviews", adminReviewsRouter);
app.use("/admin/notifications", adminNotificationsRouter);
app.use("/admin/settings", adminSettingsRouter);
app.use("/admin/blog", adminBlogRouter);
// Each call proxies a billed Mapbox Directions request — rate-limited so a
// runaway client (or abuse) can't drive up usage unbounded.
const directionsRateLimit = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
app.use("/directions", directionsRateLimit, directionsRouter);
// Nominatim's usage policy caps us at ~1 request/sec app-wide (enforced in
// the service itself) — this per-IP limit just keeps one runaway client from
// eating that whole shared budget.
const geocodeRateLimit = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
app.use("/geocode", geocodeRateLimit, geocodeRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);
