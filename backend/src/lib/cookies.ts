import type { Request, Response } from "express";

/**
 * httpOnly auth-cookie helpers. Tokens are handed to the browser as httpOnly
 * cookies so JavaScript (and therefore XSS payloads) can never read them.
 *
 *  - pg_access_token  → short-lived JWT (matches JWT_ACCESS_EXPIRES_IN)
 *  - pg_refresh_token → long-lived JWT (matches the session window)
 *
 * Both are SameSite=Lax so cross-site form posts can't ride them (CSRF), and
 * `secure` in production so they only travel over HTTPS.
 */

export const ACCESS_COOKIE = "pg_access_token";
export const REFRESH_COOKIE = "pg_refresh_token";

/** Splits a raw `Cookie` header into name → value pairs. */
export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(value);
      } catch {
        out[key] = value;
      }
    }
  }
  return out;
}

/** Reads a single cookie from an Express request. */
export function getCookie(req: Request, name: string): string | undefined {
  return parseCookies(req.headers.cookie)[name];
}

/** JWT `exp` (seconds) → cookie maxAge in ms, so the cookie dies with the token. */
function maxAgeFromToken(token: string): number | undefined {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")
    );
    if (typeof payload?.exp === "number") return payload.exp * 1000 - Date.now();
  } catch {
    // not a JWT — fall back to caller-provided default
  }
  return undefined;
}

function cookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
  };
}

/** Sets the auth cookies from freshly minted tokens. */
export function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const base = cookieOptions();
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...base,
    maxAge: maxAgeFromToken(accessToken) ?? 15 * 60 * 1000,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...base,
    maxAge: maxAgeFromToken(refreshToken) ?? 7 * 24 * 60 * 60 * 1000,
  });
}

/** Clears the auth cookies (logout / session end). */
export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions());
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}
