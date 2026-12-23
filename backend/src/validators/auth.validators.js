import { z } from 'zod';

const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(8).max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    message: 'Le mot de passe dépasse la limite acceptée par bcrypt',
  });
const loginPassword = z.string().min(1).max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    message: 'Le mot de passe dépasse la limite acceptée par bcrypt',
  });

export const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).optional().default(''),
  email,
  password,
});

export const loginSchema = z.object({ email, password: loginPassword });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token: z.string().min(1), password });

export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  email: email.optional(),
}).refine((profile) => Object.keys(profile).length > 0, {
  message: 'Fournissez au moins un champ à modifier',
});
