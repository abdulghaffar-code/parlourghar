import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-reviews.service";

export const adminReviewsRouter = Router();
adminReviewsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminReviewsRouter.get("/", asyncHandler(async (_req, res) => res.json(await service.listReviews())));

// Hide/unhide a review — removes (or restores) it from every public/client
// surface without deleting the row.
adminReviewsRouter.patch(
  "/:reviewId/hidden",
  asyncHandler(async (req, res) => {
    res.json(await service.setHidden(req.params.reviewId, Boolean(req.body?.hidden)));
  })
);

// Permanently delete a review.
adminReviewsRouter.delete(
  "/:reviewId",
  asyncHandler(async (req, res) => {
    res.json(await service.deleteReview(req.params.reviewId));
  })
);
