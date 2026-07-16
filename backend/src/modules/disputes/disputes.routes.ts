import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./disputes.service";

export const disputesRouter = Router();
disputesRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

disputesRouter.get("/", asyncHandler(async (_req, res) => res.json(await service.list())));
disputesRouter.get("/:id", asyncHandler(async (req, res) => res.json(await service.getOne(req.params.id))));
disputesRouter.post("/", asyncHandler(async (req, res) => res.json(await service.create(req.body))));
disputesRouter.post(
  "/:id/messages",
  asyncHandler(async (req, res) => res.json(await service.addMessage(req.params.id, req.body.message, req.body.senderType)))
);
disputesRouter.patch(
  "/:id/resolve",
  asyncHandler(async (req, res) => res.json(await service.resolve(req.params.id, req.body.action, req.user!.id)))
);
