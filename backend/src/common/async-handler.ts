import { NextFunction, Request, RequestHandler, Response } from "express";

// Express 5 types expose req.params as string | string[]; our routes only
// use single-segment params, so narrow the handler's Request accordingly.
type RouteRequest = Omit<Request, "params"> & { params: Record<string, string> };

export const asyncHandler =
  (fn: (req: RouteRequest, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req as RouteRequest, res, next)).catch(next);
  };
