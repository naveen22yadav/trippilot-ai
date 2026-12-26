import { Router } from 'express';
import { z } from 'zod';
import { getPackingList, regeneratePackingList, updatePackingList } from '../controllers/packingController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const updatePackingSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().optional(),
      label: z.string().min(1).max(120),
      category: z.string().max(40).optional(),
      reason: z.string().max(140).optional(),
      essential: z.boolean().optional(),
      checked: z.boolean().optional(),
    })
  ),
});

router.get('/:tripId', requireAuth, getPackingList);
router.post('/:tripId/regenerate', requireAuth, regeneratePackingList);
router.put('/:tripId', requireAuth, validateBody(updatePackingSchema), updatePackingList);

export default router;
