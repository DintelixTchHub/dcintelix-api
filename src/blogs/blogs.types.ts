import { BlogStatus } from "@prisma/client";

export interface CreateBlogInput {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  category: string;
  readTime: number;
  image?: string | null;
  imageKey?: string | null;
  status?: BlogStatus;
  scheduledAt?: Date | null;
  publishedAt?: Date | null;
}

export type CreateBlogFields = Omit<CreateBlogInput, "slug" | "readTime"> & {
  readTime: number;
};

export type UpdateBlogInput = Partial<CreateBlogInput>;
export type UpdateBlogFields = Partial<CreateBlogFields>;
