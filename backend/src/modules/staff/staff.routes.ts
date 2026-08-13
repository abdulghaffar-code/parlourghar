import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles, requireApprovedSalon } from "../../middleware/roles.middleware";
import * as staffService from "./staff.service";

export const staffRouter = Router();
staffRouter.use(requireAuth, requireRoles("SALON_OWNER"), requireApprovedSalon);

staffRouter.get("/", asyncHandler(async (req, res) => res.json(await staffService.list(req.user!.id))));

staffRouter.post("/", asyncHandler(async (req, res) => res.json(await staffService.create(req.user!.id, req.body))));

staffRouter.patch("/:id", asyncHandler(async (req, res) => res.json(await staffService.update(req.user!.id, req.params.id, req.body))));

staffRouter.delete("/:id", asyncHandler(async (req, res) => res.json(await staffService.remove(req.user!.id, req.params.id))));

staffRouter.get("/schedule", asyncHandler(async (req, res) => res.json(await staffService.getSchedule(req.user!.id))));
