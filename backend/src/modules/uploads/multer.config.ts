import multer, { memoryStorage } from "multer";

// Buffers stay in memory just long enough to hand off to Cloudinary (or the
// local-disk dev fallback) — see lib/cloudinary.ts. No temp files on disk.
export const upload = multer({
  storage: memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});
