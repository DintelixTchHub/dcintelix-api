import { ProjectStatus } from "@prisma/client";

export interface CreateProjectInput {
  title: string;
  category: string;
  shortDescription: string;
  detailedDescription: string;
  tags: string[];
  image: string;
  imageKey?: string | null;
  siteURL?: string | null;
  comingSoon: boolean;
  challenge?: string | null;
  solution?: string | null;
  results?: string | null;
  isFeatured: boolean;
  status?: ProjectStatus;
}

export type CreateProjectFields = Omit<CreateProjectInput, "image"> & {
  image?: string;
};

export type UpdateProjectInput = Partial<CreateProjectInput>;

export type UpdateProjectFields = Partial<Omit<CreateProjectInput, "image">> & {
  image?: string;
};
