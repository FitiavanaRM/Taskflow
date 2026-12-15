import { z } from 'zod';

const projectFields = {
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(['active', 'completed', 'archived']),
};

export const createProjectSchema = z.object({
  name: projectFields.name,
  description: projectFields.description,
  status: projectFields.status.optional(),
});

export const updateProjectSchema = z.object({
  name: projectFields.name.optional(),
  description: projectFields.description,
  status: projectFields.status.optional(),
}).refine((project) => Object.keys(project).length > 0, {
  message: 'Fournissez au moins un champ à modifier',
});
