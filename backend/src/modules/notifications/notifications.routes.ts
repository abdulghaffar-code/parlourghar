import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import * as notificationsService from "./notifications.service";

/** The signed-in user's own notification inbox (any role). */
export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await notificationsService.listMine(req.user!.sub));
  })
);

notificationsRouter.patch(
  "/read-all",
  asyncHandler(async (req, res) => {
    res.json(await notificationsService.markAllRead(req.user!.sub));
  })
);

notificationsRouter.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    res.json(await notificationsService.markOneRead(req.user!.sub, req.params.id));
  })
);
