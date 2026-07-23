import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import * as authService from "./auth.service";
import { loginSchema, registerSchema } from "./auth.schemas";

export const authRouter = Router();

authRouter.post(
  "/register",
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.register(req.body));
  })
);

authRouter.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.login(req.body));
  })
);

authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    res.json(await authService.refresh(req.body?.refreshToken));
  })
);

authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    res.json(await authService.logout(req.body?.refreshToken));
  })
);

authRouter.post(
  "/exchange",
  asyncHandler(async (req, res) => {
    res.json(await authService.exchange(req.body?.token));
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await authService.me(req.user!.sub));
  })
);
