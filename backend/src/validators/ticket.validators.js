import { z } from 'zod';
import { TICKET_STATUSES } from '../constants/ticketStatus.js';

export const createTicketSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(5000).optional(),
  estimatedDate: z.coerce.date().optional(),
});

const estimatedDateValue = z.string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Date invalide')
  .transform((value) => new Date(value));

export const updateTicketSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(TICKET_STATUSES).optional(),
  estimatedDate: z.union([estimatedDateValue, z.null()]).optional(),
  assignees: z.array(z.string().regex(/^[a-f\d]{24}$/i, 'Identifiant utilisateur invalide'))
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, 'Un utilisateur ne peut être affecté qu’une fois')
    .optional(),
}).refine((changes) => Object.keys(changes).length > 0, {
  message: 'Fournissez au moins un champ à modifier',
});
