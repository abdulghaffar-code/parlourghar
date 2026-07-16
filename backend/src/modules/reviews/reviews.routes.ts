import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import * as reviewsService from "./reviews.service";

export const reviewsRouter = Router();

reviewsRouter.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await reviewsService.create(req.user!.sub, req.body));
  })
);
