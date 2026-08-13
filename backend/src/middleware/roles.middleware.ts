import { RequestHandler } from "express";
import { prisma } from "../lib/prisma";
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

/**
 * Gates the actual merchant-dashboard/staff/payouts APIs to salons the admin
 * has approved. Login itself no longer blocks unapproved SALON_OWNER
 * accounts (so the frontend can route them to the "under review" /
 * onboarding-wizard screens instead of a bare error) — this middleware is
 * what still keeps an unapproved owner from reading or writing real
 * dashboard data. Mirrors the messages auth.service.ts used to throw at
 * login time. Apply *after* requireAuth + requireRoles("SALON_OWNER").
 */
export const requireApprovedSalon: RequestHandler = async (req, _res, next) => {
  try {
    const salon = await prisma.salon.findUnique({
      where: { ownerId: req.user!.id },
      select: { onboardingStatus: true },
    });
    if (!salon || salon.onboardingStatus !== "APPROVED") {
      return next(
        new ForbiddenError(
          salon?.onboardingStatus === "PENDING_REVIEW"
            ? "Your salon registration is under review. We'll notify you once it's approved."
            : salon?.onboardingStatus === "REJECTED"
              ? "Your salon registration was not approved. Please contact support for more information."
              : "Please complete your salon registration first."
        )
      );
    }
    next();
  } catch (err) {
    next(err);
  }
};
