import { RequestHandler } from "express";
import multer from "multer";
import path from "path";
import { createError } from "./errorHandler";

const allowedTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes[extension] === file.mimetype) return callback(null, true);
    callback(createError("Blog cover image must be a JPG, PNG, or WebP file", 400));
  },
});

export const blogImageUpload: RequestHandler = (req, res, next) => {
  imageUpload.single("imageFile")(req, res, (error) => {
    if (error) {
      next(createError(error.message, 400));
      return;
    }
    next();
  });
};
