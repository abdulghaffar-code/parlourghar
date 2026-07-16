import { ErrorRequestHandler } from "express";
import { AppError } from "../common/app-error";

export const errorMiddleware: ErrorRequestHandler = (err, req, res, _next) => {
  const status = err instanceof AppError ? err.status : 500;
  const body = err instanceof AppError ? err.body : { message: "Internal server error" };

  if (!(err instanceof AppError)) {
    console.error("[500]", err);
  }

  res.status(status).json({
    statusCode: status,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    ...body,
  });
};
