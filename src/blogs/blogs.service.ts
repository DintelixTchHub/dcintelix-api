import { BlogStatus } from "@prisma/client";
import { prisma } from "../config/database";
import { CreateBlogInput, UpdateBlogInput } from "./blogs.types";

export const createBlog = (data: CreateBlogInput) =>
  prisma.blog.create({ data });

export const listPublishedBlogs = () =>
  prisma.blog.findMany({
    where: { status: BlogStatus.PUBLISHED },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });

export const findPublishedBlogBySlug = (slug: string) =>
  prisma.blog.findFirst({
    where: { slug, status: BlogStatus.PUBLISHED },
  });

export const listAdminBlogs = () =>
  prisma.blog.findMany({ orderBy: { updatedAt: "desc" } });

export const findBlogById = (id: string) =>
  prisma.blog.findUnique({ where: { id } });

export const updateBlog = (id: string, data: UpdateBlogInput) =>
  prisma.blog.update({ where: { id }, data });

export const deleteBlog = (id: string) =>
  prisma.blog.delete({ where: { id } });

export const publishDueBlogs = async (now: Date = new Date()) => {
  const result = await prisma.blog.updateMany({
    where: {
      status: BlogStatus.SCHEDULED,
      scheduledAt: { lte: now },
    },
    data: {
      status: BlogStatus.PUBLISHED,
      publishedAt: now,
      updatedAt: now,
    },
  });
  return result.count;
};
