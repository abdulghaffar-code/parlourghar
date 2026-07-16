import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { BadRequestError } from "../../common/app-error";
import { upload } from "./multer.config";
import * as uploadsService from "./uploads.service";

export const uploadsRouter = Router();
uploadsRouter.use(requireAuth);

uploadsRouter.post("/file", upload.single("file"), (req, res) => {
  const file = req.file;
  if (!file) throw new BadRequestError("No file provided");
  res.json({ url: uploadsService.getFileUrl(file.filename), filename: file.filename });
});
