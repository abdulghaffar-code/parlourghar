import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as onboardingService from "./onboarding.service";

export const onboardingRouter = Router();
onboardingRouter.use(requireAuth, requireRoles("SALON_OWNER"));

onboardingRouter.get(
  "/progress",
  asyncHandler(async (req, res) => {
    res.json(await onboardingService.getProgress(req.user!.id));
  })
);

onboardingRouter.post(
  "/step/1",
  asyncHandler(async (req, res) => {
    res.json(await onboardingService.saveStep1(req.user!.id, req.body));
  })
);

onboardingRouter.post(
  "/step/2",
  asyncHandler(async (req, res) => {
    res.json(await onboardingService.saveStep2(req.user!.id, req.body));
  })
);

onboardingRouter.post(
  "/step/3",
  asyncHandler(async (req, res) => {
    res.json(await onboardingService.saveStep3(req.user!.id, req.body));
  })
);

onboardingRouter.post(
  "/step/4",
  asyncHandler(async (req, res) => {
    res.json(await onboardingService.saveStep4(req.user!.id, req.body));
  })
);
