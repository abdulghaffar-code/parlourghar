import { RequestHandler } from "express";
import { NotFoundError } from "../common/app-error";

export const notFoundMiddleware: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Cannot ${req.method} ${req.originalUrl}`));
};
