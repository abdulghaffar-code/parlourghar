import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-reviews.service";

export const adminReviewsRouter = Router();
adminReviewsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminReviewsRouter.get("/", asyncHandler(async (_req, res) => res.json(await service.listReviews())));
