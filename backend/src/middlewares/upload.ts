import fs from "fs";
import path from "path";
import multer from "multer";
import { AppError } from "../lib/errors";

// Upload de avatar: disco local em uploads/, servido em /uploads.
// Em produção, troque o storage por um serviço de objetos (S3, Cloudinary…)
// — ver nota no README.
export const uploadsDir = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${req.user.id}-${Date.now()}${ext}`;
    cb(null, unique);
  },
});

export const uploadAvatar = multer({
  storage,
  limits: { fileSize: MAX_AVATAR_SIZE },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype) || !ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new AppError("Formato de imagem inválido: envie JPG, PNG ou WEBP", 400));
    }
    return cb(null, true);
  },
}).single("avatar");
