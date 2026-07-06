const AUTH_WEB_URL = process.env.NEXT_PUBLIC_AUTH_WEB_URL ?? "http://localhost:3000";

/** Builds a URL into the shared auth-web admin login (never linked publicly). */
export function authWebUrl(redirectTo?: string): string {
  const url = new URL("/admin-login", AUTH_WEB_URL);
  if (redirectTo) url.searchParams.set("redirect_to", redirectTo);
  return url.toString();
}
