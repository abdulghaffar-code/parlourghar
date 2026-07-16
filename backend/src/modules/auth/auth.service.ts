import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../lib/prisma";
import { ConflictError, UnauthorizedError } from "../../common/app-error";
import type { LoginInput, RegisterInput } from "./auth.schemas";

// One-time exchange tokens already redeemed. In-memory is fine for a
// single-instance deployment; tokens expire in 2 minutes regardless.
const usedExchangeTokens = new Set<string>();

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

async function generateTokens(userId: string, email: string, role: string) {
  const payload = { sub: userId, email, role };
  const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET as string, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
  } as jwt.SignOptions);
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET as string, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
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
  const existing = await prisma.user.findUnique({ where: { email: dto.email } });
  if (existing) throw new ConflictError("Email already registered");

  const passwordHash = await bcrypt.hash(dto.password, 12);
  const user = await prisma.user.create({
    data: {
      name: dto.name,
      email: dto.email,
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
  const user = await prisma.user.findUnique({ where: { email: dto.email } });
  if (!user) throw new UnauthorizedError("Invalid credentials");

  const valid = await bcrypt.compare(dto.password, user.passwordHash);
  if (!valid) throw new UnauthorizedError("Invalid credentials");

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
  try {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET as string) as {
      sub: string;
      email: string;
      role: string;
    };
    return generateTokens(payload.sub, payload.email, payload.role);
  } catch {
    throw new UnauthorizedError("Invalid refresh token");
  }
}

export async function me(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true, role: true, area: true, avatarUrl: true, createdAt: true },
  });
}
