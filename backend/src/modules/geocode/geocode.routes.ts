import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { BadRequestError } from "../../common/app-error";
import { searchQuerySchema, reverseQuerySchema } from "./geocode.schemas";
import * as geocodeService from "./geocode.service";

export const geocodeRouter = Router();

// GET, not POST — pure reads, no auth required (used pre-signup during
// onboarding's "Register Your Parlour" flow, same convention as /directions).
geocodeRouter.get(
  "/search",
  asyncHandler(async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new BadRequestError({ message: parsed.error.flatten() });
    res.json(await geocodeService.search(parsed.data.q, parsed.data.limit));
  })
);

geocodeRouter.get(
  "/reverse",
  asyncHandler(async (req, res) => {
    const parsed = reverseQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new BadRequestError({ message: parsed.error.flatten() });
    res.json(await geocodeService.reverse(parsed.data.lat, parsed.data.lng));
  })
);
