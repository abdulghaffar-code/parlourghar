import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./broadcasts.service";

export const broadcastsRouter = Router();
broadcastsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

broadcastsRouter.get("/", asyncHandler(async (_req, res) => res.json(await service.list())));
broadcastsRouter.post("/", asyncHandler(async (req, res) => res.json(await service.create(req.body, req.user!.id))));
