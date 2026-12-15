import { z } from 'zod';

export const addProjectMemberSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(['admin', 'member']).optional().default('member'),
});
