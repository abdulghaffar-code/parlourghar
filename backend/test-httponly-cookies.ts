/**
 * End-to-end test of the httpOnly auth-cookie flow:
 *   1. Creates a throwaway SALON_OWNER + APPROVED salon in the DB.
 *   2. POST /auth/login → asserts Set-Cookie headers (httpOnly, SameSite=Lax)
 *      for pg_access_token + pg_refresh_token.
 *   3. GET /onboarding/progress authenticated ONLY by the cookies → 200.
 *   4. POST /auth/refresh → new cookies (rotation).
 *   5. POST /auth/logout → clearing cookies; progress now 401.
 *   6. Cleans up the test user.
 */
import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const API = process.env.API_URL ?? "http://localhost:3004";

const email = `cookie.test.${Date.now()}@example.com`;
const password = "CookieTest@123";

interface StoredCookie { name: string; value: string; attrs: Record<string, string> }

function parseSetCookie(header: string): StoredCookie {
  const [first, ...rest] = header.split(";");
  const eq = first.indexOf("=");
  const attrs: Record<string, string> = {};
  for (const raw of rest) {
    const p = raw.trim();
    const i = p.indexOf("=");
    if (i === -1) attrs[p.toLowerCase()] = "true";
    else attrs[p.slice(0, i).toLowerCase()] = p.slice(i + 1).trim();
  }
  return { name: first.slice(0, eq).trim(), value: first.slice(eq + 1).trim(), attrs };
}

function cookieHeader(cookies: StoredCookie[]): string {
  return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}

async function main() {
  const checks: Array<[string, boolean]> = [];
  const check = (name: string, ok: boolean) => {
    checks.push([name, ok]);
    console.log(`  ${ok ? "✅" : "❌"} ${name}`);
  };

  console.log("── Setup test user ───────────────────────────────────────────");
  const user = await prisma.user.create({
    data: {
      name: "Cookie Test Owner",
      email,
      phone: "+923009998877",
      passwordHash: await bcrypt.hash(password, 10),
      role: "SALON_OWNER",
      isEmailVerified: true,
      area: "Gulshan",
    },
  });
  await prisma.salon.create({
    data: {
      ownerId: user.id,
      slug: `cookie-test-${Date.now()}`,
      name: "Cookie Test Salon",
      area: "Gulshan",
      address: "Street 9",
      ownerName: "Cookie Test Owner",
      whatsapp: "+923009998877",
      contactEmail: email,
      onboardingStatus: "APPROVED",
    },
  });

  console.log("── 1. POST /auth/login (Origin = network IP, like another PC) ──");
  const loginRes = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://192.168.81.3:3000",
    },
    body: JSON.stringify({ email, password }),
  });
  const setCookies = loginRes.headers.getSetCookie?.() ?? [];
  const parsed = setCookies.map(parseSetCookie);

  check("login returns 200", loginRes.status === 200);
  check(
    "CORS allows the network origin",
    loginRes.headers.get("access-control-allow-origin") === "http://192.168.81.3:3000"
  );
  check("sets pg_access_token cookie", parsed.some((c) => c.name === "pg_access_token"));
  check("sets pg_refresh_token cookie", parsed.some((c) => c.name === "pg_refresh_token"));

  const access = parsed.find((c) => c.name === "pg_access_token");
  const refresh = parsed.find((c) => c.name === "pg_refresh_token");
  check("access cookie is HttpOnly", access?.attrs.httponly === "true");
  check("refresh cookie is HttpOnly", refresh?.attrs.httponly === "true");
  check("access cookie SameSite=Lax", access?.attrs.samesite?.toLowerCase() === "lax");
  check("refresh cookie SameSite=Lax", refresh?.attrs.samesite?.toLowerCase() === "lax");
  check("access cookie has max-age", !!access?.attrs["max-age"] && Number(access.attrs["max-age"]) > 0);
  check("refresh cookie has max-age", !!refresh?.attrs["max-age"] && Number(refresh.attrs["max-age"]) > 0);

  console.log("\nRaw Set-Cookie:");
  for (const s of setCookies) console.log(`  ${s}`);

  console.log("\n── 2. GET /onboarding/progress (cookies only, no auth header) ──");
  const jar = parsed.filter((c) => c.name.startsWith("pg_"));
  const progressRes = await fetch(`${API}/onboarding/progress`, {
    headers: { Cookie: cookieHeader(jar) },
  });
  const progress = (await progressRes.json()) as Record<string, unknown>;
  check("progress returns 200", progressRes.status === 200);
  check("progress identifies the salon owner", progress?.contactEmail === email);

  console.log("\n── 3. POST /auth/refresh (cookie rotation) ────────────────────");
  const refreshRes = await fetch(`${API}/auth/refresh`, {
    method: "POST",
    headers: { Cookie: cookieHeader(jar) },
  });
  const rotated = (refreshRes.headers.getSetCookie?.() ?? []).map(parseSetCookie);
  check("refresh returns 200", refreshRes.status === 200);
  check("refresh rotates pg_access_token", rotated.some((c) => c.name === "pg_access_token"));
  check("refresh rotates pg_refresh_token", rotated.some((c) => c.name === "pg_refresh_token"));

  console.log("\n── 4. POST /auth/logout (clears cookies) ──────────────────────");
  const logoutRes = await fetch(`${API}/auth/logout`, {
    method: "POST",
    headers: { Cookie: cookieHeader(jar) },
  });
  const cleared = (logoutRes.headers.getSetCookie?.() ?? []).map(parseSetCookie);
  check("logout returns 200", logoutRes.status === 200);
  console.log("\nLogout Set-Cookie:");
  for (const s of logoutRes.headers.getSetCookie?.() ?? []) console.log(`  ${s}`);

  // A cookie is considered cleared when it's expired (Max-Age <= 0 and/or
  // Expires in the past) and its value is empty.
  const isCleared = (c?: StoredCookie) =>
    !!c &&
    c.value === "" &&
    (Number(c.attrs["max-age"] ?? Infinity) <= 0 ||
      (!!c.attrs.expires && new Date(c.attrs.expires).getTime() < Date.now()));
  const accessCleared = cleared.find((c) => c.name === "pg_access_token");
  check("access cookie cleared (expired)", isCleared(accessCleared));
  const refreshCleared = cleared.find((c) => c.name === "pg_refresh_token");
  check("refresh cookie cleared (expired)", isCleared(refreshCleared));

  console.log("\n── 5. Progress WITHOUT cookies → 401 ─────────────────────────");
  const noAuthRes = await fetch(`${API}/onboarding/progress`);
  check("progress without cookies returns 401", noAuthRes.status === 401);

  const allPass = checks.every(([, ok]) => ok);
  console.log("\n" + (allPass ? "✅ ALL COOKIE CHECKS PASSED" : "❌ SOME CHECKS FAILED"));
  return allPass;
}

main()
  .then(async (ok) => {
    const u = await prisma.user.findUnique({ where: { email } });
    await prisma.$transaction([
      prisma.salon.deleteMany({ where: { ownerId: u?.id ?? "" } }),
      prisma.user.deleteMany({ where: { email } }),
    ]);
    console.log("🧹 Cleanup done.");
    await prisma.$disconnect();
    process.exit(ok ? 0 : 1);
  })
  .catch(async (e) => {
    console.error("❌ Test error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
