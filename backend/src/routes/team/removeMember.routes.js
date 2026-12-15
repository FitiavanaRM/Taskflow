import { Router } from 'express';
import { removeProjectMember } from '../../controllers/team/removeMember.controller.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

router.delete('/:projectId/members/:userId', requireAuth, removeProjectMember);

export default router;
