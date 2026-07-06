const AUTH_WEB_URL = process.env.NEXT_PUBLIC_AUTH_WEB_URL ?? "http://localhost:3000";

/** Builds a URL into the shared auth-web login/register experience, pre-selecting the Salon Owner tab. */
export function authWebUrl(path: "/login" | "/register", redirectTo?: string): string {
  const url = new URL(path, AUTH_WEB_URL);
  url.searchParams.set("role", "SALON_OWNER");
  if (redirectTo) url.searchParams.set("redirect_to", redirectTo);
  return url.toString();
}
