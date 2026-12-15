import { Router } from 'express';
import { addProjectMember } from '../../controllers/team/addMember.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { addProjectMemberSchema } from '../../validators/team/addMember.validator.js';

const router = Router();

router.post('/:projectId/members', requireAuth, validateBody(addProjectMemberSchema), addProjectMember);

export default router;
