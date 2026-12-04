import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import { blogImageUpload } from "../middleware/blogImageUpload";
import {
  createAdminBlog,
  deleteAdminBlog,
  getAdminBlogs,
  getPublicBlog,
  getPublicBlogs,
  updateAdminBlog,
} from "./blogs.controller";

const publicRouter = Router();
publicRouter.get("/", getPublicBlogs);
publicRouter.get("/:slug", getPublicBlog);

const adminRouter = Router();
adminRouter.use(authMiddleware);
adminRouter.get("/", getAdminBlogs);
adminRouter.post("/", blogImageUpload, createAdminBlog);
adminRouter.patch("/:id", blogImageUpload, updateAdminBlog);
adminRouter.delete("/:id", deleteAdminBlog);

export { publicRouter, adminRouter };
