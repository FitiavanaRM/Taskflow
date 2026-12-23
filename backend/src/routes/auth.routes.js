import { Router } from 'express';
import {
  getProfile,
  login,
  logout,
  register,
  requestPasswordReset,
  resetPassword,
  updateProfile,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  profileSchema,
} from '../validators/auth.validators.js';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getProfile);
router.patch('/me', requireAuth, validateBody(profileSchema), updateProfile);
router.post('/forgot-password', validateBody(forgotPasswordSchema), requestPasswordReset);
router.post('/reset-password', validateBody(resetPasswordSchema), resetPassword);

export default router;
