import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-salons.service";

export const adminSalonsRouter = Router();
adminSalonsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminSalonsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string>;
    res.json(
      await service.list({
        search: q.search,
        status: q.status,
        page: q.page ? Number(q.page) : undefined,
        limit: q.limit ? Number(q.limit) : undefined,
      })
    );
  })
);

adminSalonsRouter.patch("/:id/suspend", asyncHandler(async (req, res) => res.json(await service.suspend(req.params.id, req.user!.id))));
adminSalonsRouter.patch(
  "/:id/flag",
  asyncHandler(async (req, res) => res.json(await service.flag(req.params.id, req.user!.id, req.body.reason)))
);
adminSalonsRouter.patch(
  "/:id/release-flag",
  asyncHandler(async (req, res) => res.json(await service.releaseFlag(req.params.id, req.user!.id)))
);
adminSalonsRouter.patch(
  "/:id/commission",
  asyncHandler(async (req, res) => res.json(await service.updateCommission(req.params.id, req.user!.id, req.body.rate)))
);
