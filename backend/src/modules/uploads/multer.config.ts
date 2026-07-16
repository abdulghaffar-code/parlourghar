import multer, { diskStorage } from "multer";
import { extname, join } from "path";

export const upload = multer({
  storage: diskStorage({
    destination: join(process.cwd(), "uploads"),
    filename: (_req, file, cb) => {
      const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, `${unique}${extname(file.originalname)}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
});
