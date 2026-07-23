import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../lib/prisma";
import { ConflictError, ForbiddenError, UnauthorizedError } from "../../common/app-error";
import type { LoginInput, RegisterInput } from "./auth.schemas";

// One-time exchange tokens already redeemed. In-memory is fine for a
// single-instance deployment; tokens expire in 2 minutes regardless.
const usedExchangeTokens = new Set<string>();

// Refresh tokens revoked via logout (or forced elsewhere). Self-cleaning:
// each entry removes itself once the token would have expired anyway, so
// this never grows unbounded on a single-instance deployment.
const revokedRefreshTokens = new Set<string>();

function revokeRefreshToken(token: string) {
  revokedRefreshTokens.add(token);
  try {
    const decoded = jwt.decode(token) as { exp?: number } | null;
    if (decoded?.exp) {
      const msUntilExpiry = decoded.exp * 1000 - Date.now();
      setTimeout(() => revokedRefreshTokens.delete(token), Math.max(0, msUntilExpiry)).unref();
      return;
    }
  } catch {
    // fall through to default cleanup below
  }
  // Unknown/undecodable expiry — clear after the max possible session length.
  setTimeout(() => revokedRefreshTokens.delete(token), SESSION_MAX_HOURS * 3600 * 1000).unref();
}

type SafeUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  area: string | null;
  avatarUrl: string | null;
  createdAt: Date;
};

// Hard session cap: the user must log in again this many hours after login,
// no matter how active they are (refresh can't extend past it).
const SESSION_MAX_HOURS = Number(process.env.SESSION_MAX_HOURS ?? 24);

/**
 * @param sessionExp absolute unix-seconds time the session must end. Omitted on
 * a fresh login/register (starts a new 24h window); passed on refresh so the
 * new tokens never live past the original login + 24h.
 */
async function generateTokens(userId: string, email: string, role: string, sessionExp?: number) {
  const now = Math.floor(Date.now() / 1000);
  const absExp = sessionExp ?? now + SESSION_MAX_HOURS * 3600;
  const refreshTtl = Math.max(1, absExp - now); // seconds left in the session

  const payload = { sub: userId, email, role };
  const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET as string, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
  } as jwt.SignOptions);
  const refreshToken = jwt.sign({ ...payload, sessionExp: absExp }, process.env.JWT_REFRESH_SECRET as string, {
    expiresIn: refreshTtl,
  } as jwt.SignOptions);
  return { accessToken, refreshToken };
}

async function createExchangeToken(userId: string) {
  return jwt.sign(
    { sub: userId, type: "exchange" },
    (process.env.JWT_EXCHANGE_SECRET ?? process.env.JWT_ACCESS_SECRET) as string,
    { expiresIn: "2m" }
  );
}

/** SALON_OWNER accounts need onboardingStatus so auth-web knows whether to send them to onboarding or the dashboard. */
async function withOnboardingStatus<T extends { id: string; role: string }>(user: T) {
  if (user.role !== "SALON_OWNER") return user;
  const salon = await prisma.salon.findUnique({
    where: { ownerId: user.id },
    select: { onboardingStatus: true },
  });
  return { ...user, onboardingStatus: salon?.onboardingStatus ?? "DRAFT" };
}

async function buildAuthResult(user: SafeUser) {
  const tokens = await generateTokens(user.id, user.email, user.role);
  const exchangeToken = await createExchangeToken(user.id);
  const enrichedUser = await withOnboardingStatus(user);
  return { user: enrichedUser, tokens, exchangeToken };
}

export async function register(dto: RegisterInput) {
  // Emails are case-insensitive — store and look up a normalized form.
  const email = dto.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError("Email already registered");

  const passwordHash = await bcrypt.hash(dto.password, 12);
  const user = await prisma.user.create({
    data: {
      name: dto.name,
      email,
      phone: dto.phone,
      area: dto.area,
      passwordHash,
      role: dto.role ?? "CLIENT",
    },
    select: { id: true, name: true, email: true, phone: true, role: true, area: true, avatarUrl: true, createdAt: true },
  });

  return buildAuthResult(user);
}

export async function login(dto: LoginInput) {
  const email = dto.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new UnauthorizedError("Invalid credentials");

  const valid = await bcrypt.compare(dto.password, user.passwordHash);
  if (!valid) throw new UnauthorizedError("Invalid credentials");

  if (user.isSuspended) {
    throw new ForbiddenError("Your account has been suspended. Contact support for help.");
  }

  const { passwordHash: _, ...safeUser } = user;
  return buildAuthResult(safeUser);
}

/** Redeems a one-time exchange token (minted at login/register) for a real session. */
export async function exchange(token: string) {
  let payload: { sub: string; type?: string };
  try {
    payload = jwt.verify(token, (process.env.JWT_EXCHANGE_SECRET ?? process.env.JWT_ACCESS_SECRET) as string) as {
      sub: string;
      type?: string;
    };
  } catch {
    throw new UnauthorizedError("Invalid or expired exchange token");
  }
  if (payload.type !== "exchange") {
    throw new UnauthorizedError("Invalid token type");
  }
  if (usedExchangeTokens.has(token)) {
    throw new UnauthorizedError("Exchange token already used");
  }
  usedExchangeTokens.add(token);

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw new UnauthorizedError();

  const { passwordHash: _, ...safeUser } = user;
  const tokens = await generateTokens(user.id, user.email, user.role);
  const enrichedUser = await withOnboardingStatus(safeUser);
  return { user: enrichedUser, tokens };
}

export async function refresh(refreshToken: string) {
  if (!refreshToken) throw new UnauthorizedError("Invalid refresh token");
  if (revokedRefreshTokens.has(refreshToken)) {
    throw new UnauthorizedError("Session has been signed out. Please sign in again.");
  }

  let payload: { sub: string; email: string; role: string; sessionExp?: number };
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET as string) as typeof payload;
  } catch {
    throw new UnauthorizedError("Invalid refresh token");
  }

  // Enforce the hard session cap — once the window has passed, force re-login.
  const now = Math.floor(Date.now() / 1000);
  if (payload.sessionExp && payload.sessionExp <= now) {
    throw new UnauthorizedError("Session expired. Please sign in again.");
  }

  // A suspended account loses access immediately, even mid-session.
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { isSuspended: true } });
  if (!user || user.isSuspended) throw new UnauthorizedError("Invalid refresh token");

  return generateTokens(payload.sub, payload.email, payload.role, payload.sessionExp);
}

/** Revokes a refresh token server-side so it can't be used again after logout. */
export async function logout(refreshToken?: string) {
  if (refreshToken) revokeRefreshToken(refreshToken);
  return { success: true };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true, role: true, area: true, avatarUrl: true, createdAt: true },
  });
  if (!user) return null;
  return withOnboardingStatus(user);
}
