import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { BadRequestError } from "../../common/app-error";
import * as salonsService from "./salons.service";
import { nearbySalonsSchema } from "./salons.schemas";

export const salonsRouter = Router();

salonsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = req.query as Record<string, string>;
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(
      await salonsService.findAll({
        area: query.area,
        service: query.service,
        openNow: query.openNow === "true",
        hasBackupGenerator: query.hasBackupGenerator === "true",
        femaleOnly: query.femaleOnly === "true",
        hasParking: query.hasParking === "true",
        minPrice: query.minPrice ? Number(query.minPrice) : undefined,
        maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
        page: query.page ? Number(query.page) : 1,
        limit: query.limit ? Number(query.limit) : 10,
      })
    );
  })
);

salonsRouter.get(
  "/featured",
  asyncHandler(async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(await salonsService.findFeatured());
  })
);

// IMPORTANT: register /all and /nearby BEFORE /:slug so they aren't captured as a slug.
salonsRouter.get(
  "/all",
  asyncHandler(async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(await salonsService.findAllApproved());
  })
);

salonsRouter.get(
  "/nearby",
  asyncHandler(async (req, res) => {
    const parsed = nearbySalonsSchema.safeParse(req.query);
    if (!parsed.success) {
      throw new BadRequestError({ message: parsed.error.flatten() });
    }
    const { lat, lng, radiusKm } = parsed.data;
    res.json(await salonsService.findNearby(lat, lng, radiusKm));
  })
);

salonsRouter.get(
  "/:slug",
  asyncHandler(async (req, res) => {
    res.json(await salonsService.findBySlug(req.params.slug));
  })
);

salonsRouter.get(
  "/:salonId/services",
  asyncHandler(async (req, res) => {
    res.json(await salonsService.getServices(req.params.salonId));
  })
);

salonsRouter.get(
  "/:salonId/staff",
  asyncHandler(async (req, res) => {
    res.json(await salonsService.getStaff(req.params.salonId));
  })
);

salonsRouter.get(
  "/:salonId/reviews",
  asyncHandler(async (req, res) => {
    res.json(await salonsService.getReviews(req.params.salonId));
  })
);

// Which time slots on a given date are already booked — feeds the booking
// wizard's Step 2 slot grid so a client can't tap a slot someone else holds.
salonsRouter.get(
  "/:salonId/booked-slots",
  asyncHandler(async (req, res) => {
    const date = req.query.date as string | undefined;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestError("A valid date (YYYY-MM-DD) is required.");
    }
    res.json(await salonsService.getBookedSlots(req.params.salonId, date));
  })
);
