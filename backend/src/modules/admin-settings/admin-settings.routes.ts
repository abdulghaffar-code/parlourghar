import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { requireAuth } from "../../middleware/auth.middleware";
import { requireRoles } from "../../middleware/roles.middleware";
import * as service from "./admin-settings.service";

export const adminSettingsRouter = Router();
adminSettingsRouter.use(requireAuth, requireRoles("ADMIN", "SUPER_ADMIN"));

// Serialize to a flat `key → value` object so the API contract is plain strings.
function toFlat(map: Map<string, { value: string }>) {
  return Object.fromEntries(Array.from(map, ([k, v]) => [k, v.value]));
}

adminSettingsRouter.get("/", asyncHandler(async (_req, res) => {
  const map = await service.getAll();
  res.json(toFlat(map));
}));

adminSettingsRouter.put("/", asyncHandler(async (req, res) => {
  const map = await service.updateAll(req.body ?? {});
  res.json(toFlat(map));
}));
