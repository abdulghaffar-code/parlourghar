import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-notifications.service";

export const adminNotificationsRouter = Router();
adminNotificationsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminNotificationsRouter.get("/", asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : undefined;
  res.json(await service.getFeed(limit));
}));

adminNotificationsRouter.patch("/read", asyncHandler(async (_req, res) => res.json(await service.markAllRead())));
