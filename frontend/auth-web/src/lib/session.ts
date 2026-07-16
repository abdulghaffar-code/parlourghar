import { NextResponse } from "next/server";
import { AUTH_STRATEGY, COOKIE_DOMAIN } from "./config";

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Production: session cookie is scoped to the whole root domain, so a plain
 * redirect to the destination subdomain is enough — the browser already
 * carries it.
 *
 * Development: ports don't share cookies, so the destination app's
 * `/auth/callback` route must exchange a short-lived one-time token for a
 * real session itself.
 */
export function buildRedirectUrl(destination: string, exchangeToken: string): string {
  if (AUTH_STRATEGY === "shared-cookie") {
    return destination;
  }

  const url = new URL(destination);
  const callback = new URL("/auth/callback", url.origin);
  callback.searchParams.set("token", exchangeToken);
  callback.searchParams.set("redirect_to", url.pathname + url.search);
  return callback.toString();
}

export function attachSessionCookies(res: NextResponse, tokens: Tokens): void {
  if (AUTH_STRATEGY !== "shared-cookie") return;

  const shared = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    domain: COOKIE_DOMAIN,
  };
  res.cookies.set("pg_at", tokens.accessToken, { ...shared, maxAge: 60 * 15 });
  res.cookies.set("pg_rt", tokens.refreshToken, { ...shared, maxAge: 60 * 60 * 24 * 7 });
}
