import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-dashboard.service";

export const adminDashboardRouter = Router();
adminDashboardRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminDashboardRouter.get("/stats", asyncHandler(async (_req, res) => res.json(await service.getStats())));
adminDashboardRouter.get("/weekly-velocity", asyncHandler(async (_req, res) => res.json(await service.getWeeklyVelocity())));
adminDashboardRouter.get("/top-locations", asyncHandler(async (_req, res) => res.json(await service.getTopLocations())));
adminDashboardRouter.get("/recent-events", asyncHandler(async (_req, res) => res.json(await service.getRecentEvents())));
