import { RequestHandler } from "express";
import { ZodSchema } from "zod";
import { BadRequestError } from "../common/app-error";

export const validate =
  (schema: ZodSchema): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new BadRequestError({ message: result.error.flatten() }));
    }
    req.body = result.data;
    next();
  };
