import { Router } from 'express';
import { createTicket, listProjectTickets } from '../controllers/ticket.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createTicketSchema } from '../validators/ticket.validators.js';

const router = Router();

router.use(requireAuth);
router.route('/:projectId/tickets')
  .post(validateBody(createTicketSchema), createTicket)
  .get(listProjectTickets);

export default router;
