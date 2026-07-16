import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import * as favoritesService from "./favorites.service";

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

favoritesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await favoritesService.list(req.user!.sub));
  })
);

favoritesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await favoritesService.add(req.user!.sub, req.body));
  })
);

favoritesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json(await favoritesService.remove(req.params.id, req.user!.sub));
  })
);
