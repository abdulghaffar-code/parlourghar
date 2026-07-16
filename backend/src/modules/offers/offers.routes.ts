import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import * as offersService from "./offers.service";

export const offersRouter = Router();

offersRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await offersService.findAll());
  })
);
