import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import { projectImageUpload } from "../middleware/projectImageUpload";
import {
  createAdminProject,
  getAdminProjects,
  getFeaturedProjects,
  getPublicProjects,
  updateAdminProject,
} from "./projects.controller";

const publicRouter = Router();
publicRouter.get("/", getPublicProjects);
publicRouter.get("/featured", getFeaturedProjects);

const adminRouter = Router();
adminRouter.use(authMiddleware);
adminRouter.get("/", getAdminProjects);
adminRouter.post("/", projectImageUpload, createAdminProject);
adminRouter.patch("/:id", projectImageUpload, updateAdminProject);

export { publicRouter, adminRouter };
