import { ProjectStatus } from "@prisma/client";
import { createError } from "../middleware/errorHandler";
import { CreateProjectFields, UpdateProjectFields } from "./projects.types";

export const projectCategories = [
  "Website Design",
  "Web Applications",
  "E-commerce Development",
  "Mobile Apps",
  "Logo Design",
  "Flyer Design",
] as const;

const text = (value: unknown, field: string, maximum = 5000): string => {
  if (typeof value !== "string" || !value.trim())
    throw createError(`${field} is required`, 400);
  const parsed = value.trim();
  if (parsed.length > maximum)
    throw createError(`${field} must be ${maximum} characters or fewer`, 400);
  return parsed;
};

const optionalText = (
  value: unknown,
  field: string,
  maximum = 2000,
): string | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string")
    throw createError(`${field} must be a string`, 400);
  const parsed = value.trim();
  if (parsed.length > maximum)
    throw createError(`${field} must be ${maximum} characters or fewer`, 400);
  return parsed || null;
};

const url = (value: string, field: string, allowRelative = false): string => {
  if (allowRelative && value.startsWith("/") && !value.startsWith("//"))
    return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "http:" || parsed.protocol === "https:")
      return value;
  } catch {
    // Report invalid URLs through the same validation error below.
  }
  throw createError(`${field} must be an HTTP or HTTPS URL`, 400);
};

const optionalUrl = (value: unknown, field: string): string | null | undefined => {
  const parsed = optionalText(value, field, 2048);
  return parsed ? url(parsed, field) : parsed;
};

const category = (value: unknown): string => {
  const parsed = text(value, "Category", 50);
  if (!projectCategories.includes(parsed as (typeof projectCategories)[number]))
    throw createError("Select a valid project category", 400);
  return parsed;
};

const tags = (value: unknown): string[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 10)
    throw createError("Tags must be a list of up to 10 items", 400);
  return value.map((tag) => text(tag, "Tag", 50));
};

const booleanValue = (value: unknown, field: string, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  if (typeof value !== "boolean")
    throw createError(`${field} must be true or false`, 400);
  return value;
};

const projectStatus = (value: unknown): ProjectStatus => {
  if (
    typeof value !== "string" ||
    !Object.values(ProjectStatus).includes(value as ProjectStatus)
  )
    throw createError("Select a valid project status", 400);
  return value as ProjectStatus;
};

export const validateCreateProject = (
  body: Record<string, unknown>,
): CreateProjectFields => ({
  title: text(body.title, "Title", 120),
  category: category(body.category),
  shortDescription: text(body.shortDescription, "Short description", 300),
  detailedDescription: text(body.detailedDescription, "Project details", 3000),
  tags: tags(body.tags),
  ...(body.image !== undefined && {
    image: url(text(body.image, "Image URL", 2048), "Image URL", true),
  }),
  siteURL: optionalUrl(body.siteURL, "Project link"),
  comingSoon: booleanValue(body.comingSoon, "Coming soon", false),
  challenge: optionalText(body.challenge, "Challenge"),
  solution: optionalText(body.solution, "Solution"),
  results: optionalText(body.results, "Results"),
  isFeatured: booleanValue(body.isFeatured, "Featured", false),
  status: body.status === undefined ? undefined : projectStatus(body.status),
});

export const validateUpdateProject = (
  body: Record<string, unknown>,
): UpdateProjectFields => ({
  ...(body.title !== undefined && { title: text(body.title, "Title", 120) }),
  ...(body.category !== undefined && { category: category(body.category) }),
  ...(body.shortDescription !== undefined && {
    shortDescription: text(body.shortDescription, "Short description", 300),
  }),
  ...(body.detailedDescription !== undefined && {
    detailedDescription: text(body.detailedDescription, "Project details", 3000),
  }),
  ...(body.tags !== undefined && { tags: tags(body.tags) }),
  ...(body.image !== undefined && {
    image: url(text(body.image, "Image URL", 2048), "Image URL", true),
  }),
  ...(body.siteURL !== undefined && { siteURL: optionalUrl(body.siteURL, "Project link") }),
  ...(body.comingSoon !== undefined && {
    comingSoon: booleanValue(body.comingSoon, "Coming soon", false),
  }),
  ...(body.challenge !== undefined && { challenge: optionalText(body.challenge, "Challenge") }),
  ...(body.solution !== undefined && { solution: optionalText(body.solution, "Solution") }),
  ...(body.results !== undefined && { results: optionalText(body.results, "Results") }),
  ...(body.isFeatured !== undefined && {
    isFeatured: booleanValue(body.isFeatured, "Featured", false),
  }),
  ...(body.status !== undefined && { status: projectStatus(body.status) }),
});
