import { RequestHandler } from "express";
import { ForbiddenError } from "../common/app-error";

export const requireRoles =
  (...roles: string[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(req.user?.role ?? "")) {
      // Give the client-facing message context, not a bare "Forbidden" —
      // e.g. someone signed in as a CLIENT hitting the salon-owner-only
      // onboarding routes needs to know *why*, not just get a stuck form.
      return next(
        new ForbiddenError(
          `This action requires a ${roles.join(" or ")} account. Your current account is a ${req.user?.role ?? "guest"} account.`
        )
      );
    }
    next();
  };
