import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-financials.service";

export const adminFinancialsRouter = Router();
adminFinancialsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminFinancialsRouter.get("/summary", asyncHandler(async (_req, res) => res.json(await service.getSummary())));
adminFinancialsRouter.get("/commissions", asyncHandler(async (_req, res) => res.json(await service.getCommissions())));
