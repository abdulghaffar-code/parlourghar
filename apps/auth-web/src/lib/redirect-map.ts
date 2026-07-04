import { APP_URLS } from "./config";

export type UserRole = "CLIENT" | "SALON_OWNER" | "ADMIN" | "SUPER_ADMIN";
export type OnboardingStatus = "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";

export interface RedirectUser {
  role: UserRole;
  onboardingStatus?: OnboardingStatus | null;
}

/** role -> destination app URL mapping (step 4 of SHARED_AUTH_PROMPT.md) */
export function resolveDestination(user: RedirectUser, redirectTo?: string | null): string {
  switch (user.role) {
    case "CLIENT":
      return `${APP_URLS.CLIENT}${redirectTo || "/"}`;

    case "SALON_OWNER": {
      const needsOnboarding = !user.onboardingStatus || user.onboardingStatus !== "APPROVED";
      const path = needsOnboarding ? "/onboarding/basic-info" : redirectTo || "/dashboard";
      return `${APP_URLS.PARLOUR}${path}`;
    }

    case "ADMIN":
    case "SUPER_ADMIN":
      return `${APP_URLS.ADMIN}${redirectTo || "/dashboard"}`;

    default:
      return APP_URLS.CLIENT;
  }
}
