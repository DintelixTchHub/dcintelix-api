import { Request, Response, NextFunction } from "express";
import type { Blog } from "@prisma/client";
import { randomUUID } from "crypto";
import path from "path";
import { createError } from "../middleware/errorHandler";
import {
  deleteBlog,
  findBlogById,
  findPublishedBlogBySlug,
  listAdminBlogs,
  listPublishedBlogs,
  createBlog,
  updateBlog,
} from "./blogs.service";
import { validateCreateBlog, validateUpdateBlog } from "./blogs.validation";
import {
  deletePrivateFile,
  getProjectImageUrl,
  uploadPrivateFile,
} from "../services/r2Service";
import { logger } from "../utils/logger";

const blogRequestData = (req: Request): Record<string, unknown> => {
  if (
    req.is("application/json") &&
    typeof req.body === "object" &&
    req.body !== null &&
    !Array.isArray(req.body)
  ) {
    return req.body as Record<string, unknown>;
  }

  if (typeof req.body?.blogData !== "string")
    throw createError("Blog data is required", 400);

  let parsed: unknown;
  try {
    parsed = JSON.parse(req.body.blogData);
  } catch {
    throw createError("Blog data must be valid JSON", 400);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    throw createError("Blog data must be an object", 400);
  return parsed as Record<string, unknown>;
};

const blogImageKey = (file: Express.Multer.File): string =>
  `blog-images/${new Date().getUTCFullYear()}/${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;

const isStoredImageKey = (image: string): boolean =>
  Boolean(image) &&
  !image.startsWith("/") &&
  !/^https?:\/\//i.test(image) &&
  !/^data:/i.test(image);

const withBlogImageUrl = async <T extends { image: string | null; imageKey: string | null }>(
  blog: T,
) => {
  const { imageKey, ...blogData } = blog;
  const storedKey =
    imageKey || (blog.image && isStoredImageKey(blog.image) ? blog.image : undefined);
  return {
    ...blogData,
    image: storedKey ? await getProjectImageUrl(storedKey) : blog.image,
  };
};

const withBlogImageUrls = async <
  T extends { image: string | null; imageKey: string | null },
>(blogs: T[]) => Promise.all(blogs.map((blog) => withBlogImageUrl(blog)));

const slugForTitle = (title: string): string => {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
  return `${slug || "article"}-${randomUUID().slice(0, 8)}`;
};

export const getPublicBlogs = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    res.json({
      success: true,
      data: await withBlogImageUrls(await listPublishedBlogs()),
    });
  } catch (error) {
    next(error);
  }
};

export const getPublicBlog = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const blog = await findPublishedBlogBySlug(req.params.slug);
    if (!blog) throw createError("Blog not found", 404);
    res.json({ success: true, data: await withBlogImageUrl(blog) });
  } catch (error) {
    next(error);
  }
};

export const getAdminBlogs = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    res.json({
      success: true,
      data: await withBlogImageUrls(await listAdminBlogs()),
    });
  } catch (error) {
    next(error);
  }
};

export const createAdminBlog = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const fields = validateCreateBlog(blogRequestData(req));
    const file = req.file;
    const imageKey = file ? blogImageKey(file) : undefined;
    if (file && imageKey) await uploadPrivateFile(file, imageKey);

    let blog: Blog;
    try {
      blog = await createBlog({
        ...fields,
        slug: slugForTitle(fields.title),
        ...(file && imageKey && {
          image: await getProjectImageUrl(imageKey),
          imageKey,
        }),
        ...(fields.status === "PUBLISHED" && { publishedAt: new Date() }),
      });
    } catch (error) {
      if (file && imageKey) {
        try {
          await deletePrivateFile(imageKey);
        } catch (cleanupError) {
          logger.warn("Failed to clean up an uploaded blog cover image", cleanupError);
        }
      }
      throw error;
    }

    res.status(201).json({ success: true, data: await withBlogImageUrl(blog) });
  } catch (error) {
    next(error);
  }
};

export const updateAdminBlog = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const existing = await findBlogById(req.params.id);
    if (!existing) throw createError("Blog not found", 404);

    const fields = validateUpdateBlog(blogRequestData(req));
    const file = req.file;
    const imageKey = file ? blogImageKey(file) : undefined;
    if (file && imageKey) await uploadPrivateFile(file, imageKey);

    const publishedAt =
      fields.status === "PUBLISHED" && existing.status !== "PUBLISHED"
        ? new Date()
        : fields.status === "DRAFT"
          ? null
          : undefined;

    let blog: Blog;
    try {
      blog = await updateBlog(req.params.id, {
        ...fields,
        ...(fields.title !== undefined && { slug: slugForTitle(fields.title) }),
        ...(publishedAt !== undefined && { publishedAt }),
        ...(file && imageKey && {
          image: await getProjectImageUrl(imageKey),
          imageKey,
        }),
      });
    } catch (error) {
      if (file && imageKey) {
        try {
          await deletePrivateFile(imageKey);
        } catch (cleanupError) {
          logger.warn("Failed to clean up a replaced blog cover image", cleanupError);
        }
      }
      throw error;
    }

    let warning: string | undefined;
    const oldImageKey =
      existing.imageKey ||
      (existing.image && isStoredImageKey(existing.image) ? existing.image : undefined);
    if (imageKey && oldImageKey) {
      try {
        await deletePrivateFile(oldImageKey);
      } catch (error) {
        logger.warn(`Failed to delete replaced blog cover image for ${req.params.id}`, error);
        warning = "The blog was saved, but its previous cover image could not be removed from storage.";
      }
    }

    res.json({
      success: true,
      data: await withBlogImageUrl(blog),
      ...(warning && { warning }),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAdminBlog = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const existing = await findBlogById(req.params.id);
    if (!existing) throw createError("Blog not found", 404);
    await deleteBlog(req.params.id);

    const imageKey =
      existing.imageKey ||
      (existing.image && isStoredImageKey(existing.image) ? existing.image : undefined);
    let warning: string | undefined;
    if (imageKey) {
      try {
        await deletePrivateFile(imageKey);
      } catch (error) {
        logger.warn(`Failed to delete blog cover image for ${req.params.id}`, error);
        warning = "The blog was deleted, but its cover image could not be removed from storage.";
      }
    }
    res.json({
      success: true,
      message: warning || "Blog deleted",
      ...(warning && { warning }),
    });
  } catch (error) {
    next(error);
  }
};
