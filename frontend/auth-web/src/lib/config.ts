// Cross-app auth config. AUTH_STRATEGY switches the session hand-off
// mechanism between local dev (different ports) and production (subdomains
// under the same root domain) without any code changes — see
// SHARED_AUTH_PROMPT.md for the full rationale.

export type AuthStrategy = "token-exchange" | "shared-cookie";

export const AUTH_STRATEGY: AuthStrategy =
  process.env.AUTH_STRATEGY === "shared-cookie" ? "shared-cookie" : "token-exchange";

// Only meaningful (and only set) when AUTH_STRATEGY === "shared-cookie",
// e.g. ".parlourghar.com". Left undefined in dev so cookies default to the
// exact host.
export const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN || undefined;

export const API_URL = process.env.API_URL ?? "http://localhost:3001";

export const APP_URLS = {
  CLIENT: process.env.NEXT_PUBLIC_CLIENT_WEB_URL ?? "http://localhost:3001",
  PARLOUR: process.env.NEXT_PUBLIC_PARLOUR_WEB_URL ?? "http://localhost:3002",
  ADMIN: process.env.NEXT_PUBLIC_ADMIN_WEB_URL ?? "http://localhost:3003",
} as const;
