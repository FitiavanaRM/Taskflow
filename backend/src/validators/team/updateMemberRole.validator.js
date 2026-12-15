import { z } from 'zod';

export const updateProjectMemberRoleSchema = z.object({
  role: z.enum(['admin', 'member']),
});
