import type { User } from "@/types";

/** role -> internal destination path, post-login/register. */
export function resolveDestination(user: User, redirectTo?: string | null): string {
  switch (user.role) {
    case "CLIENT":
      return redirectTo || "/";

    case "SALON_OWNER": {
      const needsOnboarding = !user.onboardingStatus || user.onboardingStatus !== "APPROVED";
      return needsOnboarding ? "/parlour/onboarding/basic-info" : redirectTo || "/parlour/dashboard";
    }

    case "ADMIN":
    case "SUPER_ADMIN":
      return redirectTo || "/admin/dashboard";

    default:
      return "/";
  }
}
