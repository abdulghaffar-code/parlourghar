import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import * as supportService from "./support.service";

export const supportRouter = Router();
supportRouter.use(requireAuth);

supportRouter.post(
  "/feedback",
  asyncHandler(async (req, res) => {
    res.json(await supportService.submitFeedback(req.user!.sub, req.body));
  })
);

supportRouter.post(
  "/ticket",
  asyncHandler(async (req, res) => {
    res.json(await supportService.createTicket(req.user!.sub, req.body));
  })
);
