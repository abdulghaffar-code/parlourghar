import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import { validate } from "../../middleware/validate.middleware";
import * as bookingsService from "./bookings.service";
import { createBookingSchema, updateBookingStatusSchema } from "./bookings.schemas";

export const bookingsRouter = Router();
bookingsRouter.use(requireAuth);

bookingsRouter.post(
  "/",
  validate(createBookingSchema),
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.create(req.user!.sub, req.body));
  })
);

bookingsRouter.get(
  "/my",
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.findMyBookings(req.user!.sub));
  })
);

bookingsRouter.patch(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.cancel(req.params.id, req.user!.sub));
  })
);

// Salon owner updates a booking's status (confirm / complete / etc.)
bookingsRouter.patch(
  "/:id/status",
  requireRoles("SALON_OWNER"),
  validate(updateBookingStatusSchema),
  asyncHandler(async (req, res) => {
    res.json(await bookingsService.updateStatus(req.params.id, req.user!.sub, req.body.status));
  })
);
