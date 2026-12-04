import { Request, Response, NextFunction } from "express";
import type { Project } from "@prisma/client";
import { randomUUID } from "crypto";
import path from "path";
import {
  createProject,
  findProjectById,
  listAdminProjects,
  listFeaturedProjects,
  listPublishedProjects,
  updateProject,
} from "./projects.service";
import {
  validateCreateProject,
  validateUpdateProject,
} from "./projects.validation";
import { createError } from "../middleware/errorHandler";
import {
  deletePrivateFile,
  getProjectImageUrl,
  uploadPrivateFile,
} from "../services/r2Service";
import { logger } from "../utils/logger";

const projectData = (value: unknown): Record<string, unknown> => {
  if (typeof value !== "string")
    throw createError("Project data is required", 400);

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw createError("Project data must be valid JSON", 400);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    throw createError("Project data must be an object", 400);
  return parsed as Record<string, unknown>;
};

const projectRequestData = (req: Request): Record<string, unknown> => {
  if (
    req.is("application/json") &&
    typeof req.body === "object" &&
    req.body !== null &&
    !Array.isArray(req.body)
  ) {
    return req.body as Record<string, unknown>;
  }
  return projectData(req.body?.projectData);
};

const projectImageKey = (file: Express.Multer.File): string =>
  `project-images/${new Date().getUTCFullYear()}/${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;

const isStoredImageKey = (image: string): boolean =>
  Boolean(image) &&
  !image.startsWith("/") &&
  !/^https?:\/\//i.test(image) &&
  !/^data:/i.test(image);

const withProjectImageUrl = async <
  T extends { image: string; imageKey?: string | null },
>(project: T) => {
  const { imageKey, ...projectData } = project;
  const storedKey =
    imageKey || (isStoredImageKey(project.image) ? project.image : undefined);
  return {
    ...projectData,
    image: storedKey ? await getProjectImageUrl(storedKey) : project.image,
  };
};

const withProjectImageUrls = async <
  T extends { image: string; imageKey?: string | null },
>(projects: T[]) =>
  Promise.all(projects.map((project) => withProjectImageUrl(project)));

export const getPublicProjects = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    res.json({
      success: true,
      data: await withProjectImageUrls(await listPublishedProjects()),
    });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedProjects = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    res.json({
      success: true,
      data: await withProjectImageUrls(await listFeaturedProjects()),
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminProjects = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    res.json({
      success: true,
      data: await withProjectImageUrls(await listAdminProjects()),
    });
  } catch (error) {
    next(error);
  }
};

export const createAdminProject = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const fields = validateCreateProject(projectRequestData(req));
    const file = req.file;
    const imageKey = file ? projectImageKey(file) : fields.image;
    if (!imageKey)
      throw createError("Select a project image file", 400);

    if (file) await uploadPrivateFile(file, imageKey);

    let project: Project;
    try {
      project = await createProject({
        ...fields,
        image: file ? await getProjectImageUrl(imageKey) : imageKey,
        ...(file && { imageKey }),
      });
    } catch (error) {
      if (file) {
        try {
          await deletePrivateFile(imageKey);
        } catch (cleanupError) {
          logger.warn("Failed to clean up an uploaded project image", cleanupError);
        }
      }
      throw error;
    }

    res.status(201).json({
      success: true,
      data: await withProjectImageUrl(project),
    });
  } catch (error) {
    next(error);
  }
};

export const updateAdminProject = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const existing = await findProjectById(req.params.id);
    if (!existing)
      throw createError("Project not found", 404);
    const fields = validateUpdateProject(projectRequestData(req));
    const file = req.file;
    const imageKey = file ? projectImageKey(file) : undefined;
    if (file && imageKey) await uploadPrivateFile(file, imageKey);

    let project: Project;
    try {
      project = await updateProject(req.params.id, {
        ...fields,
        ...(file && imageKey && {
          image: await getProjectImageUrl(imageKey),
          imageKey,
        }),
        ...(fields.image !== undefined && !file && { imageKey: null }),
      });
    } catch (error) {
      if (file && imageKey) {
        try {
          await deletePrivateFile(imageKey);
        } catch (cleanupError) {
          logger.warn("Failed to clean up a replaced project image", cleanupError);
        }
      }
      throw error;
    }

    const oldImageKey =
      existing.imageKey ||
      (isStoredImageKey(existing.image) ? existing.image : undefined);
    if (imageKey && oldImageKey) {
      try {
        await deletePrivateFile(oldImageKey);
      } catch (error) {
        logger.warn(`Failed to delete replaced project image for ${req.params.id}`, error);
      }
    }

    res.json({
      success: true,
      data: await withProjectImageUrl(project),
    });
  } catch (error) {
    next(error);
  }
};
