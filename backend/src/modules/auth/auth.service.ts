import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { prisma } from "../../lib/prisma";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../../common/app-error";
import { sendOtpWhatsApp, toE164Pk } from "../../lib/whatsapp";
import { sendOtpEmail } from "../../lib/mail";
import { Prisma } from "../../generated/prisma/client";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResendOtpInput,
  ResetPasswordInput,
  UpdateProfileInput,
  VerifyOtpInput,
} from "./auth.schemas";

/** True when `err` is a Prisma unique-constraint violation on the given column. */
function isDuplicateOn(err: unknown, column: string): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002" &&
    (err.meta?.target as string[] | undefined)?.includes(column) === true
  );
}

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// OTP codes are valid for exactly 2 minutes (requirement: 2-minute expiry).
const OTP_TTL_MS = 2 * 60 * 1000;

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
}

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
  gender: string | null;
  dateOfBirth: Date | null;
  isEmailVerified: boolean;
  createdAt: Date;
};

// Fields ever safe to send to the client. Never spread a raw prisma.user
// record into a response — it carries passwordHash, otpHash, isSuspended,
// etc. Use this helper to strip it down every time.
function toSafeUser(user: Record<string, unknown>): SafeUser {
  const { id, name, email, phone, role, area, avatarUrl, gender, dateOfBirth, isEmailVerified, createdAt } = user as any;
  return { id, name, email, phone, role, area, avatarUrl, gender: gender ?? null, dateOfBirth: dateOfBirth ?? null, isEmailVerified, createdAt };
}

// Hard session cap: the user must log in again this many hours after login,
// no matter how active they are (refresh can't extend past it). 168h = 7
// days — a returning visitor (refresh-token cookie still valid) is signed
// back in silently by authBootCheck() on app load, no re-entering
// credentials, right up until this cap.
const SESSION_MAX_HOURS = Number(process.env.SESSION_MAX_HOURS ?? 24 * 7);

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

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  area: true,
  avatarUrl: true,
  gender: true,
  dateOfBirth: true,
  isEmailVerified: true,
  createdAt: true,
} as const;

export async function register(dto: RegisterInput) {
  // Emails are case-insensitive — store and look up a normalized form.
  const email = dto.email.trim().toLowerCase();
  // Always stored/compared in E.164 so "0300…", "+92300…" etc. from
  // different forms all collide as the same real number.
  const normalizedPhone = toE164Pk(dto.phone);
  const existing = await prisma.user.findUnique({ where: { email } });

  // One WhatsApp number, one account — reject early (before an OTP is even
  // sent) if this number already belongs to someone else's account.
  const phoneOwner = await prisma.user.findUnique({ where: { phone: normalizedPhone }, select: { id: true } });
  if (phoneOwner && phoneOwner.id !== existing?.id) {
    throw new ConflictError("This WhatsApp number is already registered with another account.");
  }

  // A *verified* account already owns this email — never silently overwrite
  // it (that'd be a password-reset-by-anyone hole). Send them to log in instead.
  //
  // Exception: a SALON_OWNER who verified their email but never actually
  // finished submitting their salon (e.g. the browser closed right after the
  // OTP step, before onboarding step 3) isn't a genuine "this email is
  // taken" case — it's their own abandoned signup, and re-registering is
  // their only way back in since a salon this incomplete has no dashboard to
  // log into yet. Let it fall through to the resume path below, which still
  // re-arms isEmailVerified=false and requires a fresh OTP sent to the
  // WhatsApp number already on file — so this can only be completed by
  // someone with access to that number, not a hijack.
  const existingSalon =
    existing?.isEmailVerified && existing.role === "SALON_OWNER"
      ? await prisma.salon.findUnique({ where: { ownerId: existing.id }, select: { onboardingStatus: true } })
      : null;
  // Scoped to SALON_OWNER only — without this, a verified CLIENT (e.g. one
  // who signed up via "Continue with Google", which never collects a phone
  // number) re-submitting this form with the same email fell into this
  // branch too: `existingSalon` is always null for a CLIENT, so the
  // condition below was accidentally true for every verified non-owner
  // account, not just an abandoned salon onboarding. That routed the OTP to
  // `existing.phone` (null for a Google account) instead of throwing
  // "Email already registered", crashing with a confusing WhatsApp error.
  const onboardingNeverSubmitted =
    existing?.role === "SALON_OWNER" &&
    Boolean(existing?.isEmailVerified) &&
    (!existingSalon || existingSalon.onboardingStatus === "DRAFT");

  if (existing?.isEmailVerified && !onboardingNeverSubmitted) {
    throw new ConflictError("Email already registered");
  }

  const passwordHash = await bcrypt.hash(dto.password, 12);
  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);

  // Which number the OTP goes to: dto.phone (what was just typed), UNLESS
  // this is a resume of an already-VERIFIED account (the SALON_OWNER
  // incomplete-onboarding case above) — then ALWAYS the phone already on
  // file, never dto.phone. That distinction matters: a never-verified row
  // is just an abandoned attempt by whoever is filling this form right now
  // (no identity to hijack yet), so honoring a corrected phone number on
  // retry is both safe and expected. But once isEmailVerified was true,
  // this email belongs to someone real — if we delivered to whatever number
  // *this* request typed, anyone who knows that person's email could
  // "resume" their registration with an attacker-controlled phone, receive
  // the OTP themselves, and take over the account. Routing to the number
  // already on record for that case keeps the same invariant the email flow
  // had — only someone who controls the account's existing channel can
  // complete it.
  const otpPhone = existing?.isEmailVerified ? existing.phone : normalizedPhone;
  // Deliver the OTP BEFORE writing to the DB: if the WhatsApp send fails we
  // throw here, so no stranded/half-written account is ever left behind.
  await sendOtpWhatsApp(otpPhone, otp);

  // Reaching here means either the row was never verified, or it's the
  // verified-but-incomplete-onboarding SALON_OWNER case above — either way
  // nobody has actually claimed this email with a finished account yet, so
  // restarting registration resumes that same row (fresh details + a new
  // OTP) instead of bouncing off "already registered" with no way forward.
  let user;
  try {
    user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: dto.name,
            // otpPhone, not normalizedPhone directly — keeps the stored number
            // in sync with whichever number the OTP was actually just sent to
            // (see otpPhone above: the freshly typed one for a never-verified
            // retry, or the one already on file for the verified-resume case).
            phone: otpPhone,
            area: dto.area,
            passwordHash,
            role: dto.role ?? existing.role,
            // Explicit even though it's already false for a genuinely
            // never-verified row — for the "verified but onboarding never
            // submitted" resume case above, this is what re-arms the OTP gate.
            isEmailVerified: false,
            otpHash,
            otpExpiresAt,
          },
          select: SAFE_USER_SELECT,
        })
      : await prisma.user.create({
          data: {
            name: dto.name,
            email,
            phone: normalizedPhone,
            area: dto.area,
            passwordHash,
            role: dto.role ?? "CLIENT",
            isEmailVerified: false,
            otpHash,
            otpExpiresAt,
          },
          select: SAFE_USER_SELECT,
        });
  } catch (err) {
    // Safety net for a race — two requests claiming the same number at the
    // exact same moment could both pass the pre-check above; the database's
    // unique constraint is the real guarantee, this just turns its raw
    // conflict into the same friendly message.
    if (isDuplicateOn(err, "phone")) {
      throw new ConflictError("This WhatsApp number is already registered with another account.");
    }
    throw err;
  }

  // No tokens yet — the account must be verified before any login access.
  return { user, requiresVerification: true };
}

export async function login(dto: LoginInput) {
  const email = dto.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  // TEMPORARY DEBUG — remove once the "Invalid credentials" investigation
  // for findparlours@gmail.com is resolved.
  if (email === "findparlours@gmail.com") {
    console.log("[LOGIN DEBUG]", {
      email,
      userFound: !!user,
      hasPasswordHash: user ? Boolean(user.passwordHash) : null,
      passwordHashPrefix: user?.passwordHash ? user.passwordHash.slice(0, 10) : null,
      role: user?.role ?? null,
      isSuspended: user?.isSuspended ?? null,
      isEmailVerified: user?.isEmailVerified ?? null,
    });
  }
  if (!user) throw new UnauthorizedError("Invalid credentials");

  // Google-only accounts have no password to check against.
  if (!user.passwordHash) {
    throw new UnauthorizedError("This account uses Google Sign-In. Please continue with Google.");
  }

  const valid = await bcrypt.compare(dto.password, user.passwordHash);
  // TEMPORARY DEBUG
  if (email === "findparlours@gmail.com") {
    console.log("[LOGIN DEBUG] bcrypt.compare result:", valid);
  }
  if (!valid) throw new UnauthorizedError("Invalid credentials");

  if (user.isSuspended) {
    throw new ForbiddenError("Your account has been suspended. Contact support for help.");
  }

  // OTP verification gate: unverified accounts cannot log in yet.
  if (!user.isEmailVerified) {
    throw new ForbiddenError({
      message: "Please verify your account to continue. Check WhatsApp for the OTP.",
      code: "EMAIL_NOT_VERIFIED",
    });
  }

  // SALON_OWNER accounts are allowed to log in at any onboarding stage —
  // buildAuthResult attaches onboardingStatus so the frontend can route them
  // to the dashboard, the "under review" screen, or back into the wizard.
  // Actual dashboard *data* access is still gated by requireApprovedSalon on
  // the merchant-dashboard/staff/payouts routes, so an unapproved owner
  // logging in doesn't get real access to anything.
  return buildAuthResult(toSafeUser(user));
}

/**
 * "Continue with Google" — verifies the ID token Google's Identity Services
 * SDK handed the frontend, then either logs into an existing account
 * (linking it to this Google id on first use) or creates a brand-new CLIENT
 * account. Google has already verified the email, so no OTP step is needed.
 */
export async function googleLogin(idToken: string) {
  if (!idToken) throw new BadRequestError("Missing Google credential");
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new BadRequestError("Google Sign-In is not configured on this server.");
  }

  let payload: TokenPayload | undefined;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new UnauthorizedError("Invalid or expired Google credential");
  }
  if (!payload?.email) throw new UnauthorizedError("Google account has no email");

  const email = payload.email.trim().toLowerCase();
  const googleId = payload.sub;

  // 1) Already linked to this exact Google account.
  let user = await prisma.user.findUnique({ where: { googleId } });

  // 2) An existing account (password-based or previously unlinked) with the
  //    same email — link it to this Google id rather than erroring/duplicating.
  if (!user) {
    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail) {
      user = await prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          googleId,
          // Google already verified this email address.
          isEmailVerified: true,
          avatarUrl: existingByEmail.avatarUrl ?? payload.picture ?? null,
        },
      });
    }
  }

  // 3) Brand-new user — sign up as a CLIENT. Salon owners still go through
  //    the parlour onboarding wizard to register their business.
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: payload.name ?? email.split("@")[0],
        email,
        googleId,
        role: "CLIENT",
        isEmailVerified: true,
        avatarUrl: payload.picture ?? null,
      },
    });
  }

  if (user.isSuspended) {
    throw new ForbiddenError("Your account has been suspended. Contact support for help.");
  }

  // Same as password login — SALON_OWNER accounts sign in regardless of
  // onboarding stage; onboardingStatus tells the frontend where to route
  // them, and requireApprovedSalon gates the actual dashboard APIs.
  return buildAuthResult(toSafeUser(user));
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

  const tokens = await generateTokens(user.id, user.email, user.role);
  const enrichedUser = await withOnboardingStatus(toSafeUser(user));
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

/**
 * Verifies the 6-digit OTP and unlocks the account. Returns real session
 * tokens so the client is logged in immediately after a successful verify.
 * Throws BadRequestError("Invalid OTP") for wrong codes OR expired codes —
 * the frontend surfaces this as the required "Invalid OTP" error popup.
 */
export async function verifyOtp(dto: VerifyOtpInput) {
  const email = dto.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.otpHash || !user.otpExpiresAt) {
    throw new BadRequestError("Invalid OTP");
  }
  if (user.otpExpiresAt.getTime() < Date.now()) {
    throw new BadRequestError("Invalid OTP"); // expired
  }
  const valid = await bcrypt.compare(dto.otp, user.otpHash);
  if (!valid) {
    throw new BadRequestError("Invalid OTP");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { isEmailVerified: true, otpHash: null, otpExpiresAt: null },
  });

  const enrichedUser = await withOnboardingStatus(toSafeUser({ ...user, isEmailVerified: true }));
  const tokens = await generateTokens(user.id, user.email, user.role);
  return { user: enrichedUser, tokens };
}

/** Regenerates a fresh 2-minute OTP and sends it again over WhatsApp. */
export async function resendOtp(dto: ResendOtpInput) {
  const email = dto.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new NotFoundError("No account found for this email");

  if (user.isEmailVerified) return { sent: true }; // already verified — no-op

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { otpHash, otpExpiresAt: new Date(Date.now() + OTP_TTL_MS) },
  });

  await sendOtpWhatsApp(user.phone, otp);
  return { sent: true };
}

/**
 * Sends a 6-digit password-reset OTP to the account's EMAIL — deliberately
 * the one OTP flow that goes over email instead of WhatsApp (every other OTP
 * in this file uses sendOtpWhatsApp): the person is standing on a "forgot
 * password" form because they typed their email, not their phone, and a
 * lost/inaccessible WhatsApp number would otherwise lock them out of their
 * own reset. Reuses the same otpHash/otpExpiresAt columns the registration
 * flow uses — once an account is verified those fields sit idle, so this is
 * the same one-time-code mechanism repurposed for "prove you own this
 * account" rather than a second, parallel one. Doesn't reveal whether the
 * email exists beyond what resendOtp already does (same NotFoundError
 * convention), and Google-only accounts (no passwordHash) are told to use
 * Google Sign-In instead, since they have no password to reset.
 */
export async function forgotPassword(dto: ForgotPasswordInput) {
  const email = dto.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new NotFoundError("No account found for this email");
  if (!user.passwordHash) {
    throw new BadRequestError("This account uses Google Sign-In. Please continue with Google.");
  }

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { otpHash, otpExpiresAt: new Date(Date.now() + OTP_TTL_MS) },
  });

  await sendOtpEmail(email, otp);
  return { sent: true };
}

/**
 * Verifies the password-reset OTP and sets a new password. Deliberately
 * does NOT log the user in — unlike verifyOtp, this isn't the tail end of a
 * signup, so they sign in fresh with the new password afterward.
 */
export async function resetPassword(dto: ResetPasswordInput) {
  const email = dto.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.otpHash || !user.otpExpiresAt || user.otpExpiresAt.getTime() < Date.now()) {
    throw new BadRequestError("Invalid or expired code");
  }
  const valid = await bcrypt.compare(dto.otp, user.otpHash);
  if (!valid) {
    throw new BadRequestError("Invalid or expired code");
  }

  const passwordHash = await bcrypt.hash(dto.newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, otpHash: null, otpExpiresAt: null },
  });

  return { success: true };
}

/** Revokes a refresh token server-side so it can't be used again after logout. */
export async function logout(refreshToken?: string) {
  if (refreshToken) revokeRefreshToken(refreshToken);
  return { success: true };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: SAFE_USER_SELECT,
  });
  if (!user) return null;
  return withOnboardingStatus(user);
}

/** Updates profile credentials (name, phone, area, avatar) and optionally the password. */
export async function updateProfile(userId: string, dto: UpdateProfileInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found");

  const data: any = {};
  if (dto.name !== undefined) data.name = dto.name.trim();
  // Normalized the same way as registration, so a number already claimed
  // there (in whatever format) is recognized as claimed here too.
  if (dto.phone !== undefined) data.phone = dto.phone ? toE164Pk(dto.phone) : null;
  if (dto.area !== undefined) data.area = dto.area ?? null;
  if (dto.avatarUrl !== undefined) data.avatarUrl = dto.avatarUrl;
  if (dto.gender !== undefined) data.gender = dto.gender || null;
  if (dto.dateOfBirth !== undefined) data.dateOfBirth = dto.dateOfBirth ? new Date(dto.dateOfBirth) : null;

  if (dto.newPassword) {
    // Google-only accounts have no password yet — let them set their first
    // one without proving a "current" password that never existed.
    if (user.passwordHash) {
      if (!dto.currentPassword) {
        throw new BadRequestError("Current password is required to set a new password");
      }
      const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!valid) throw new BadRequestError("Current password is incorrect");
    }
    data.passwordHash = await bcrypt.hash(dto.newPassword, 12);
  }

  let updated;
  try {
    updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: SAFE_USER_SELECT,
    });
  } catch (err) {
    if (isDuplicateOn(err, "phone")) {
      throw new ConflictError("This WhatsApp number is already registered with another account.");
    }
    throw err;
  }
  return withOnboardingStatus(updated);
}

/**
 * Registers (or overwrites) this account's Expo push token, called by the
 * RN app once on notification-permission grant / app boot. Single latest
 * token per account — a reinstall or new device simply replaces the old
 * one rather than accumulating a device list, matching the schema comment
 * on User.expoPushToken. Consumed by the push-dispatch helper alongside the
 * existing `emit*` socket helpers (see realtime/push.ts).
 */
export async function registerPushToken(userId: string, token: string) {
  await prisma.user.update({ where: { id: userId }, data: { expoPushToken: token } });
  return { success: true };
}
