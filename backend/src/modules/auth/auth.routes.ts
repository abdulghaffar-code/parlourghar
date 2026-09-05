import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { getCookie, REFRESH_COOKIE, setAuthCookies, clearAuthCookies } from "../../lib/cookies";
import * as authService from "./auth.service";
import {
  forgotPasswordSchema,
  loginSchema,
  registerPushTokenSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyOtpSchema,
} from "./auth.schemas";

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
    const result = await authService.login(req.body);
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    res.json(result);
  })
);

authRouter.post(
  "/google",
  asyncHandler(async (req, res) => {
    const result = await authService.googleLogin(req.body?.idToken);
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    res.json(result);
  })
);

authRouter.post(
  "/verify-otp",
  validate(verifyOtpSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.verifyOtp(req.body);
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    res.json(result);
  })
);

authRouter.post(
  "/resend-otp",
  validate(resendOtpSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.resendOtp(req.body));
  })
);

authRouter.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.forgotPassword(req.body));
  })
);

authRouter.post(
  "/reset-password",
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.resetPassword(req.body));
  })
);

// Refresh token is read from the httpOnly cookie (body kept as a fallback so
// the endpoint stays usable by non-browser clients during the transition).
authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const refreshToken = getCookie(req, REFRESH_COOKIE) ?? req.body?.refreshToken;
    const tokens = await authService.refresh(refreshToken);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    res.json(tokens);
  })
);

authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const refreshToken = getCookie(req, REFRESH_COOKIE) ?? req.body?.refreshToken;
    clearAuthCookies(res);
    res.json(await authService.logout(refreshToken));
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

authRouter.patch(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.updateProfile(req.user!.sub, req.body));
  })
);

// Called by the mobile app once it has an Expo push token — see
// registerPushToken()'s doc comment and realtime/push.ts for the dispatch side.
authRouter.post(
  "/push-token",
  requireAuth,
  validate(registerPushTokenSchema),
  asyncHandler(async (req, res) => {
    res.json(await authService.registerPushToken(req.user!.sub, req.body.token));
  })
);
