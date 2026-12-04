import { BlogStatus } from "@prisma/client";
import { createError } from "../middleware/errorHandler";
import { CreateBlogFields, UpdateBlogFields } from "./blogs.types";

export const blogCategories = [
  "Technology",
  "Business",
  "Website",
  "Mobile Application",
] as const;

const text = (value: unknown, field: string, maximum: number): string => {
  if (typeof value !== "string" || !value.trim())
    throw createError(`${field} is required`, 400);
  const parsed = value.trim();
  if (parsed.length > maximum)
    throw createError(`${field} must be ${maximum} characters or fewer`, 400);
  return parsed;
};

const category = (value: unknown): string => {
  const parsed = text(value, "Category", 50);
  if (!blogCategories.includes(parsed as (typeof blogCategories)[number]))
    throw createError("Select a valid blog category", 400);
  return parsed;
};

const status = (value: unknown): BlogStatus => {
  if (
    typeof value !== "string" ||
    !Object.values(BlogStatus).includes(value as BlogStatus)
  )
    throw createError("Select a valid blog status", 400);
  return value as BlogStatus;
};

const scheduledDate = (value: unknown): Date | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (
    typeof value !== "string" ||
    !/(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
  ) {
    throw createError("Scheduled publication time must include a timezone", 400);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime()))
    throw createError("Scheduled publication time is invalid", 400);
  return parsed;
};

const readTime = (content: string): number =>
  Math.max(1, Math.ceil(content.split(/\s+/).filter(Boolean).length / 200));

export const validateCreateBlog = (
  body: Record<string, unknown>,
): CreateBlogFields => {
  const content = text(body.content, "Content", 30000);
  const blogStatus = body.status === undefined ? BlogStatus.DRAFT : status(body.status);
  const schedule = scheduledDate(body.scheduledAt);
  if (blogStatus === BlogStatus.SCHEDULED) {
    if (!schedule) throw createError("Choose a scheduled publication date and time", 400);
    if (schedule.getTime() <= Date.now())
      throw createError("Scheduled publication must be in the future", 400);
  } else if (schedule) {
    throw createError("A scheduled date is only valid for a scheduled blog", 400);
  }

  return {
    title: text(body.title, "Title", 140),
    excerpt: text(body.excerpt, "Excerpt", 400),
    content,
    author: text(body.author, "Author", 100),
    category: category(body.category),
    readTime: readTime(content),
    status: blogStatus,
    scheduledAt: blogStatus === BlogStatus.SCHEDULED ? schedule : null,
  };
};

export const validateUpdateBlog = (
  body: Record<string, unknown>,
): UpdateBlogFields => {
  const content = body.content === undefined
    ? undefined
    : text(body.content, "Content", 30000);
  const blogStatus = body.status === undefined ? undefined : status(body.status);
  const schedule = scheduledDate(body.scheduledAt);
  if (blogStatus === BlogStatus.SCHEDULED && !schedule)
    throw createError("Choose a scheduled publication date and time", 400);
  if (blogStatus !== undefined && blogStatus !== BlogStatus.SCHEDULED && schedule)
    throw createError("A scheduled date is only valid for a scheduled blog", 400);

  return {
    ...(body.title !== undefined && { title: text(body.title, "Title", 140) }),
    ...(body.excerpt !== undefined && { excerpt: text(body.excerpt, "Excerpt", 400) }),
    ...(content !== undefined && { content, readTime: readTime(content) }),
    ...(body.author !== undefined && { author: text(body.author, "Author", 100) }),
    ...(body.category !== undefined && { category: category(body.category) }),
    ...(blogStatus !== undefined && { status: blogStatus }),
    ...(schedule !== undefined && { scheduledAt: schedule }),
  };
};
