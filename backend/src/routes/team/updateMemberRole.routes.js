import { Router } from 'express';
import { updateProjectMemberRole } from '../../controllers/team/updateMemberRole.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { updateProjectMemberRoleSchema } from '../../validators/team/updateMemberRole.validator.js';

const router = Router();

router.patch(
  '/:projectId/members/:userId',
  requireAuth,
  validateBody(updateProjectMemberRoleSchema),
  updateProjectMemberRole,
);

export default router;
