import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles, requireApprovedSalon } from "../../middleware/roles.middleware";
import * as service from "./merchant-dashboard.service";

export const merchantDashboardRouter = Router();
merchantDashboardRouter.use(requireAuth, requireRoles("SALON_OWNER"), requireApprovedSalon);

merchantDashboardRouter.get("/stats", asyncHandler(async (req, res) => res.json(await service.getStats(req.user!.id))));

merchantDashboardRouter.get(
  "/completeness",
  asyncHandler(async (req, res) => res.json(await service.getCompleteness(req.user!.id)))
);

merchantDashboardRouter.get(
  "/today-schedule",
  asyncHandler(async (req, res) => res.json(await service.getTodaySchedule(req.user!.id)))
);

merchantDashboardRouter.get(
  "/clients",
  asyncHandler(async (req, res) => res.json(await service.getClients(req.user!.id, req.query.search as string | undefined)))
);

merchantDashboardRouter.get(
  "/bookings",
  asyncHandler(async (req, res) => res.json(await service.getBookings(req.user!.id, req.query.status as string | undefined)))
);

merchantDashboardRouter.get(
  "/bookings/availability",
  asyncHandler(async (req, res) => res.json(await service.getBookingAvailability(req.user!.id, req.query.date as string)))
);

merchantDashboardRouter.post(
  "/bookings",
  asyncHandler(async (req, res) => res.json(await service.createManualBooking(req.user!.id, req.body)))
);

merchantDashboardRouter.get("/services", asyncHandler(async (req, res) => res.json(await service.getServices(req.user!.id))));

merchantDashboardRouter.post(
  "/services",
  asyncHandler(async (req, res) => res.json(await service.createService(req.user!.id, req.body)))
);

merchantDashboardRouter.patch(
  "/services/:id",
  asyncHandler(async (req, res) => res.json(await service.updateService(req.user!.id, req.params.id, req.body)))
);

merchantDashboardRouter.delete(
  "/services/:id",
  asyncHandler(async (req, res) => res.json(await service.removeService(req.user!.id, req.params.id)))
);

merchantDashboardRouter.patch(
  "/services/:id/price",
  asyncHandler(async (req, res) => res.json(await service.updateServicePrice(req.user!.id, req.params.id, req.body.price)))
);

merchantDashboardRouter.get("/offers", asyncHandler(async (req, res) => res.json(await service.getOffers(req.user!.id))));

merchantDashboardRouter.post(
  "/offers",
  asyncHandler(async (req, res) => res.json(await service.createOffer(req.user!.id, req.body)))
);

merchantDashboardRouter.patch(
  "/offers/:id",
  asyncHandler(async (req, res) => res.json(await service.updateOffer(req.user!.id, req.params.id, req.body)))
);

merchantDashboardRouter.delete(
  "/offers/:id",
  asyncHandler(async (req, res) => res.json(await service.removeOffer(req.user!.id, req.params.id)))
);

merchantDashboardRouter.get("/reviews", asyncHandler(async (req, res) => res.json(await service.getReviews(req.user!.id))));

merchantDashboardRouter.patch(
  "/accepting-bookings",
  asyncHandler(async (req, res) => res.json(await service.toggleAcceptingBookings(req.user!.id, req.body.value)))
);

merchantDashboardRouter.get("/media", asyncHandler(async (req, res) => res.json(await service.getMedia(req.user!.id))));

merchantDashboardRouter.put(
  "/media",
  asyncHandler(async (req, res) => res.json(await service.updateMedia(req.user!.id, req.body)))
);

merchantDashboardRouter.get("/settings", asyncHandler(async (req, res) => res.json(await service.getSettings(req.user!.id))));

merchantDashboardRouter.put(
  "/settings",
  asyncHandler(async (req, res) => res.json(await service.updateSettings(req.user!.id, req.body)))
);
