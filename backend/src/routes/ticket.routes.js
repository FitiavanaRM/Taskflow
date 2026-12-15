import { Router } from 'express';
import {
  createTicket,
  deleteTicket,
  listProjectTickets,
  updateTicket,
} from '../controllers/ticket.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createTicketSchema, updateTicketSchema } from '../validators/ticket.validators.js';

const router = Router();

router.use(requireAuth);
router.route('/:projectId/tickets')
  .post(validateBody(createTicketSchema), createTicket)
  .get(listProjectTickets);
router.route('/:projectId/tickets/:ticketId')
  .patch(validateBody(updateTicketSchema), updateTicket)
  .delete(deleteTicket);

export default router;
