import { z } from 'zod';

export const createTicketSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(5000).optional(),
  estimatedDate: z.coerce.date().optional(),
});
