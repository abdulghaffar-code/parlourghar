import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import { validate } from "../../middleware/validate.middleware";
import * as reviewsService from "./reviews.service";
import { createReviewSchema, replySchema } from "./reviews.schemas";

export const reviewsRouter = Router();

// A client's own submitted reviews — requires authentication.
reviewsRouter.get(
  "/my",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await reviewsService.findMy(req.user!.sub));
  })
);

// Latest platform reviews (public — powers the homepage "Client Love" section).
reviewsRouter.get(
  "/latest",
  asyncHandler(async (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 6;
    res.json(await reviewsService.findLatest(limit));
  })
);

// Submit a review — requires authentication AND a completed booking at the salon.
reviewsRouter.post(
  "/",
  requireAuth,
  validate(createReviewSchema),
  asyncHandler(async (req, res) => {
    res.json(await reviewsService.create(req.user!.sub, req.body));
  })
);

// Salon owner replies publicly to a review left on their own salon.
reviewsRouter.patch(
  "/:reviewId/reply",
  requireAuth,
  requireRoles("SALON_OWNER"),
  validate(replySchema),
  asyncHandler(async (req, res) => {
    res.json(
      await reviewsService.reply(req.params.reviewId, req.user!.id, req.body.merchantReply)
    );
  })
);
