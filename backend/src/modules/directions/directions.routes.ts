import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { BadRequestError } from "../../common/app-error";
import { routeSchema } from "./directions.schemas";
import * as directionsService from "./directions.service";

export const directionsRouter = Router();

// GET, not POST — this is a pure read (no state changes), same convention as
// GET /salons/nearby. Query params, validated the same way.
directionsRouter.get(
  "/route",
  asyncHandler(async (req, res) => {
    const parsed = routeSchema.safeParse(req.query);
    if (!parsed.success) {
      throw new BadRequestError({ message: parsed.error.flatten() });
    }
    res.json(await directionsService.getRoute(parsed.data));
  })
);
