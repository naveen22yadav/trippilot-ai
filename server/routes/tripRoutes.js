import { Router } from 'express';
import { z } from 'zod';
import {
  listCatalogDestinations,
  listTrips,
  getTrip,
  createTrip,
  updateTrip,
  deleteTrip,
  regenerateTripItinerary,
  recalculateBudget,
} from '../controllers/tripController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const createTripSchema = z.object({
  title: z.string().max(120).optional(),
  origin: z.string().min(2, 'Starting city is required.').max(80),
  destination: z.string().min(2, 'Destination is required.').max(80),
  startDate: z.string().min(8, 'Departure date is required.'),
  endDate: z.string().min(8, 'Return date is required.'),
  travellers: z.coerce.number().int().min(1).max(20),
  budget: z.coerce.number().min(1000, 'Budget must be at least ₹1,000.').max(10000000),
  travelStyle: z.enum(['Budget', 'Moderate', 'Luxury']).default('Moderate'),
  interests: z.array(z.string()).default([]),
  transportPreference: z.enum(['Train', 'Bus', 'Flight', 'Car', 'Flexible']).default('Flexible'),
  accommodationPreference: z.string().max(100).optional(),
});

const updateTripSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  budget: z.coerce.number().min(1000).max(10000000).optional(),
  travellers: z.coerce.number().int().min(1).max(20).optional(),
  travelStyle: z.enum(['Budget', 'Moderate', 'Luxury']).optional(),
  transportPreference: z.enum(['Train', 'Bus', 'Flight', 'Car', 'Flexible']).optional(),
  accommodationPreference: z.string().max(100).optional(),
  status: z.enum(['Planned', 'Upcoming', 'Completed', 'Draft']).optional(),
  itinerary: z.array(z.any()).optional(),
  hotel: z.any().optional(),
});

const budgetCalcSchema = z.object({
  budget: z.coerce.number().min(1000),
  travellers: z.coerce.number().int().min(1).max(20).default(1),
  durationDays: z.coerce.number().int().min(1).max(30).default(3),
  travelStyle: z.enum(['Budget', 'Moderate', 'Luxury']).default('Moderate'),
  transportPreference: z.enum(['Train', 'Bus', 'Flight', 'Car', 'Flexible']).default('Flexible'),
  destination: z.string().optional(),
  origin: z.string().optional(),
  itinerary: z.array(z.any()).optional(),
});

// Public catalog endpoint for landing page & inspiration
router.get('/catalog/destinations', listCatalogDestinations);
router.post('/budget/calculate', validateBody(budgetCalcSchema), recalculateBudget);

// Protected trip endpoints
router.get('/', requireAuth, listTrips);
router.post('/', requireAuth, validateBody(createTripSchema), createTrip);
router.get('/:id', requireAuth, getTrip);
router.put('/:id', requireAuth, validateBody(updateTripSchema), updateTrip);
router.delete('/:id', requireAuth, deleteTrip);
router.post('/:id/regenerate', requireAuth, regenerateTripItinerary);

export default router;
