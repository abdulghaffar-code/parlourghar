import { RequestHandler } from "express";
import { ForbiddenError } from "../common/app-error";

export const requireRoles =
  (...roles: string[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(req.user?.role ?? "")) return next(new ForbiddenError());
    next();
  };
