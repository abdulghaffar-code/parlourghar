import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../common/async-handler";
import { BadRequestError } from "../../common/app-error";
import { upload } from "./multer.config";
import { uploadFile } from "../../lib/cloudinary";

export const uploadsRouter = Router();
uploadsRouter.use(requireAuth);

uploadsRouter.post(
  "/file",
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) throw new BadRequestError("No file provided");
    try {
      const url = await uploadFile(file.buffer, file.originalname);
      res.json({ url });
    } catch (err) {
      if (err instanceof Error && err.message === "CLOUDINARY_TIMEOUT") {
        throw new BadRequestError("The image storage service is taking too long to respond. Please try again in a moment.");
      }
      throw err;
    }
  })
);
