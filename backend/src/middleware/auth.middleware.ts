import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { ForbiddenError, UnauthorizedError } from "../common/app-error";
import { ACCESS_COOKIE, getCookie } from "../lib/cookies";

const suspensionCache = new Map<string, { isSuspended: boolean, expiresAt: number }>();

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    // The access token now primarily rides in the httpOnly pg_access_token
    // cookie (browser sends it automatically). The Authorization header is
    // still honoured for non-browser / legacy clients.
    const header = req.headers.authorization;
    const token =
      header?.startsWith("Bearer ")
        ? header.slice("Bearer ".length)
        : getCookie(req, ACCESS_COOKIE);
    if (!token) throw new UnauthorizedError();

    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET ?? "fallback_secret") as {
      sub: string;
      email: string;
      role: string;
    };

    const now = Date.now();
    let cached = suspensionCache.get(payload.sub);
    
    if (!cached || cached.expiresAt < now) {
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, role: true, isSuspended: true },
      });
      if (!user) throw new UnauthorizedError();
      cached = { isSuspended: user.isSuspended, expiresAt: now + 5 * 60 * 1000 };
      suspensionCache.set(payload.sub, cached);
    }
    
    // Blocks access the moment an account is suspended, even with a still-valid
    // access token issued before the suspension.
    if (cached.isSuspended) throw new ForbiddenError("Your account has been suspended.");

    req.user = { id: payload.sub, sub: payload.sub, role: payload.role, email: payload.email };
    next();
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthorizedError) return next(err);
    next(new UnauthorizedError());
  }
};
