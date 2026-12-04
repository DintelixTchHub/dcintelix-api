import { ProjectStatus } from "@prisma/client";
import { prisma } from "../config/database";
import { CreateProjectInput, UpdateProjectInput } from "./projects.types";

export const createProject = (data: CreateProjectInput) =>
  prisma.project.create({ data });

export const listPublishedProjects = () =>
  prisma.project.findMany({
    where: { status: ProjectStatus.PUBLISHED },
    orderBy: { createdAt: "desc" },
  });

export const listFeaturedProjects = () =>
  prisma.project.findMany({
    where: {
      status: ProjectStatus.PUBLISHED,
      isFeatured: true,
    },
    orderBy: { createdAt: "desc" },
  });

export const listAdminProjects = () =>
  prisma.project.findMany({ orderBy: { createdAt: "desc" } });

export const findProjectById = (id: string) =>
  prisma.project.findUnique({ where: { id } });

export const updateProject = (id: string, data: UpdateProjectInput) =>
  prisma.project.update({ where: { id }, data });
