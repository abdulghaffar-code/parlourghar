import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-clients.service";

export const adminClientsRouter = Router();
adminClientsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminClientsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string>;
    res.json(
      await service.list({
        search: q.search,
        standing: q.standing,
        page: q.page ? Number(q.page) : undefined,
        limit: q.limit ? Number(q.limit) : undefined,
      })
    );
  })
);

adminClientsRouter.get(
  "/export",
  asyncHandler(async (_req, res) => {
    const csv = await service.exportCsv();
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=clients.csv");
    res.send(csv);
  })
);

adminClientsRouter.get("/:id", asyncHandler(async (req, res) => res.json(await service.getDetail(req.params.id))));

adminClientsRouter.patch("/:id/suspend", asyncHandler(async (req, res) => res.json(await service.suspend(req.params.id, req.user!.id))));
adminClientsRouter.patch(
  "/:id/reactivate",
  asyncHandler(async (req, res) => res.json(await service.reactivate(req.params.id, req.user!.id)))
);
