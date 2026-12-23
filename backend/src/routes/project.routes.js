import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
  getDashboard,
} from '../controllers/project.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validators.js';

const router = Router();

router.use(requireAuth);
router.get('/dashboard', getDashboard);
router.route('/')
  .post(validateBody(createProjectSchema), createProject)
  .get(listProjects);
router.route('/:projectId')
  .get(getProject)
  .patch(validateBody(updateProjectSchema), updateProject)
  .delete(deleteProject);

export default router;
