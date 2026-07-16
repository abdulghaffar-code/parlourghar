import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import * as salonsService from "./salons.service";

export const salonsRouter = Router();

salonsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = req.query as Record<string, string>;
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
    res.json(await salonsService.findFeatured());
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
  "/:salonId/reviews",
  asyncHandler(async (req, res) => {
    res.json(await salonsService.getReviews(req.params.salonId));
  })
);
