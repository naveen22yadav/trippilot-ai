import { Router } from 'express';
import { z } from 'zod';
import {
  getRecommendations,
  getConversation,
  sendAssistantMessage,
  generateSmartProposal,
  applyProposal,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const recommendSchema = z.object({
  origin: z.string().min(2, 'Starting location is required.').max(80),
  budget: z.coerce.number().min(2000, 'Enter a budget of at least ₹2,000.').max(10000000),
  days: z.coerce.number().int().min(1).max(21),
  activities: z.array(z.string()).default([]),
  season: z.string().default('Winter'),
});

const chatSchema = z.object({
  message: z.string().min(1, 'Please enter a message.').max(1000),
});

const proposalSchema = z.object({
  mode: z.enum(['weather', 'budget-rescue', 'what-if']),
  day: z.coerce.number().int().min(1).max(30).optional(),
  targetBudget: z.coerce.number().min(1000).max(10000000).optional(),
  days: z.coerce.number().int().min(1).max(14).optional(),
  transportPreference: z.enum(['Train', 'Bus', 'Flight', 'Car', 'Flexible']).optional(),
  destination: z.string().max(80).optional(),
  travelStyle: z.enum(['Budget', 'Moderate', 'Luxury']).optional(),
});

const applySchema = z.object({
  proposedPatch: z.record(z.any()),
});

router.post('/recommend', validateBody(recommendSchema), getRecommendations);
router.get('/chat/:tripId', requireAuth, getConversation);
router.post('/chat/:tripId', requireAuth, validateBody(chatSchema), sendAssistantMessage);
router.post('/adjust/:tripId', requireAuth, validateBody(proposalSchema), generateSmartProposal);
router.post('/apply/:tripId', requireAuth, validateBody(applySchema), applyProposal);

export default router;
