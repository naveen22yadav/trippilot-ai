import { Router } from 'express';
import { z } from 'zod';
import { signup, login, demoLogin, getProfile, updateProfile } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const signupSchema = z.object({
  name: z.string().min(2, 'Please enter your full name.').max(100),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.').max(128),
  homeCity: z.string().max(80).optional(),
  travelStyle: z.enum(['Budget', 'Moderate', 'Luxury']).optional(),
  interests: z.array(z.string()).optional(),
});

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  homeCity: z.string().max(80).optional(),
  travelStyle: z.enum(['Budget', 'Moderate', 'Luxury']).optional(),
  interests: z.array(z.string()).optional(),
  bio: z.string().max(300).optional(),
});

router.post('/signup', validateBody(signupSchema), signup);
router.post('/login', validateBody(loginSchema), login);
router.post('/demo', demoLogin);
router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, validateBody(updateProfileSchema), updateProfile);

export default router;
