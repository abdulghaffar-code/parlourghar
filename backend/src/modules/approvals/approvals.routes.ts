import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./approvals.service";

export const approvalsRouter = Router();
approvalsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

approvalsRouter.get("/", asyncHandler(async (_req, res) => res.json(await service.listPending())));
// Must be registered before /:id so the literal "slug" segment is not swallowed.
approvalsRouter.get("/slug/:slug", asyncHandler(async (req, res) => res.json(await service.getOneBySlug(req.params.slug))));
approvalsRouter.get("/:id", asyncHandler(async (req, res) => res.json(await service.getOne(req.params.id))));
approvalsRouter.patch(
  "/:id/approve",
  asyncHandler(async (req, res) => res.json(await service.approve(req.params.id, req.user!.id)))
);
approvalsRouter.patch(
  "/:id/reject",
  asyncHandler(async (req, res) => res.json(await service.reject(req.params.id, req.user!.id, req.body.note)))
);
