import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-blog.service";

export const adminBlogRouter = Router();
adminBlogRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

adminBlogRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string>;
    res.json(await service.list({ search: q.search, status: q.status }));
  })
);

adminBlogRouter.get("/:id", asyncHandler(async (req, res) => res.json(await service.getDetail(req.params.id))));

adminBlogRouter.post(
  "/",
  asyncHandler(async (req, res) => res.status(201).json(await service.create(req.user!.id, req.body)))
);

adminBlogRouter.patch("/:id", asyncHandler(async (req, res) => res.json(await service.update(req.params.id, req.user!.id, req.body))));

adminBlogRouter.patch(
  "/:id/status",
  asyncHandler(async (req, res) => res.json(await service.setStatus(req.params.id, req.user!.id, req.body.status)))
);

adminBlogRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await service.remove(req.params.id, req.user!.id);
    res.status(204).end();
  })
);
