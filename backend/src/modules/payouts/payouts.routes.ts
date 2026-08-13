import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles, requireApprovedSalon } from "../../middleware/roles.middleware";
import * as payoutsService from "./payouts.service";

export const payoutsRouter = Router();
payoutsRouter.use(requireAuth, requireRoles("SALON_OWNER"), requireApprovedSalon);

payoutsRouter.get("/settings", asyncHandler(async (req, res) => res.json(await payoutsService.getSettings(req.user!.id))));

payoutsRouter.put(
  "/settings",
  asyncHandler(async (req, res) => res.json(await payoutsService.updateSettings(req.user!.id, req.body)))
);

payoutsRouter.get("/alerts", asyncHandler(async (req, res) => res.json(await payoutsService.getAlerts(req.user!.id))));

payoutsRouter.patch("/alerts/read", asyncHandler(async (req, res) => res.json(await payoutsService.markAlertsRead(req.user!.id))));

payoutsRouter.patch(
  "/emergency-shutdown",
  asyncHandler(async (req, res) => res.json(await payoutsService.toggleEmergencyShutdown(req.user!.id, req.body.value)))
);
