import Router from 'express';
const mainRouter = Router();
import authRouter from './authRoutes';
import newsletterRouter from './newsletterRoutes';
import contactRouter from './contactRoutes';
import testimonialRouter from './testimonialRoutes';
import { adminRouter as adminCareersRouter, publicRouter as careersRouter } from '../careers/careers.routes';
import { adminRouter as adminProjectsRouter, publicRouter as projectsRouter } from '../projects/projects.routes';
import { adminRouter as adminBlogsRouter, publicRouter as blogsRouter } from '../blogs/blogs.routes';

mainRouter.use('/auth', authRouter);
mainRouter.use('/contacts', contactRouter);
mainRouter.use('/newsletter', newsletterRouter);
mainRouter.use('/testimonials', testimonialRouter);
mainRouter.use('/careers', careersRouter);
mainRouter.use('/admin/careers', adminCareersRouter);
mainRouter.use('/projects', projectsRouter);
mainRouter.use('/admin/projects', adminProjectsRouter);
mainRouter.use('/blogs', blogsRouter);
mainRouter.use('/admin/blogs', adminBlogsRouter);

export default mainRouter;