import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { ForbiddenError, UnauthorizedError } from "../common/app-error";
import { ACCESS_COOKIE, getCookie } from "../lib/cookies";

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

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, isSuspended: true },
    });
    if (!user) throw new UnauthorizedError();
    // Blocks access the moment an account is suspended, even with a still-valid
    // access token issued before the suspension.
    if (user.isSuspended) throw new ForbiddenError("Your account has been suspended.");

    req.user = { id: user.id, sub: user.id, role: user.role, email: payload.email };
    next();
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthorizedError) return next(err);
    next(new UnauthorizedError());
  }
};
