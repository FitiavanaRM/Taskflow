import { Router } from 'express';
import {
  createComment,
  deleteComment,
  listTicketComments,
  updateComment,
} from '../controllers/comment.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createCommentSchema, updateCommentSchema } from '../validators/comment.validators.js';

const router = Router();

router.use(requireAuth);
router.route('/:projectId/tickets/:ticketId/comments')
  .get(listTicketComments)
  .post(validateBody(createCommentSchema), createComment);
router.route('/:projectId/tickets/:ticketId/comments/:commentId')
  .patch(validateBody(updateCommentSchema), updateComment)
  .delete(deleteComment);

export default router;
