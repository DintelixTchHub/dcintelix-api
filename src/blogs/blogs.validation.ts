import { BlogStatus } from "@prisma/client";
import { createError } from "../middleware/errorHandler";
import { CreateBlogFields, UpdateBlogFields } from "./blogs.types";

export const blogCategories = ["Business", "Technology", "Mobile", "Design"] as const;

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

const readTime = (content: string): number =>
  Math.max(1, Math.ceil(content.split(/\s+/).filter(Boolean).length / 200));

export const validateCreateBlog = (
  body: Record<string, unknown>,
): CreateBlogFields => {
  const content = text(body.content, "Content", 30000);
  return {
    title: text(body.title, "Title", 140),
    excerpt: text(body.excerpt, "Excerpt", 400),
    content,
    author: text(body.author, "Author", 100),
    category: category(body.category),
    readTime: readTime(content),
    status: body.status === undefined ? undefined : status(body.status),
  };
};

export const validateUpdateBlog = (
  body: Record<string, unknown>,
): UpdateBlogFields => {
  const content = body.content === undefined
    ? undefined
    : text(body.content, "Content", 30000);
  return {
    ...(body.title !== undefined && { title: text(body.title, "Title", 140) }),
    ...(body.excerpt !== undefined && { excerpt: text(body.excerpt, "Excerpt", 400) }),
    ...(content !== undefined && { content, readTime: readTime(content) }),
    ...(body.author !== undefined && { author: text(body.author, "Author", 100) }),
    ...(body.category !== undefined && { category: category(body.category) }),
    ...(body.status !== undefined && { status: status(body.status) }),
  };
};
