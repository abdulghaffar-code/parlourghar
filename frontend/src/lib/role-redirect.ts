import type { User } from "@/types";

/** Auth pages we must never redirect *back* to after a successful login/signup. */
const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

function isAuthRoute(redirectTo: string | null | undefined): boolean {
  if (!redirectTo) return false;
  return AUTH_ROUTES.some((p) => redirectTo === p || redirectTo.startsWith(p + "?") || redirectTo.startsWith(p + "/"));
}

/** A redirectTo is only safe to honour if it points inside that role's own area. */
function isWithin(redirectTo: string | null | undefined, ...prefixes: string[]): boolean {
  if (!redirectTo) return false;
  return prefixes.some((p) => redirectTo === p || redirectTo.startsWith(p + "/"));
}

/** role -> internal destination path, post-login/register. */
export function resolveDestination(user: User, redirectTo?: string | null): string {
  // A redirect back to an auth page is never useful — drop it.
  const target = isAuthRoute(redirectTo) ? null : redirectTo;

  switch (user.role) {
    case "CLIENT":
      // Never bounce a client into /admin or /parlour, even if the URL said so
      return isWithin(target, "/admin", "/parlour") ? "/" : target || "/";

    case "SALON_OWNER": {
      // Only an APPROVED salon can reach the dashboard.
      if (user.onboardingStatus === "APPROVED") {
        return isWithin(target, "/parlour") && !target!.startsWith("/parlour/onboarding")
          ? target!
          : "/parlour/dashboard";
      }
      // Registration already submitted → show the pending-review screen.
      if (user.onboardingStatus === "PENDING_REVIEW") return "/parlour/onboarding/submitted";
      // DRAFT / REJECTED / new → start (or continue) the registration.
      return "/parlour/onboarding/basic-info";
    }

    case "ADMIN":
    case "SUPER_ADMIN":
      // Admins always land on their portal, ignoring any client-area redirect
      return isWithin(target, "/admin") ? target! : "/admin/dashboard";

    default:
      return "/";
  }
}
