import { storage } from '../services/storageService.js';
import { generatePackingChecklist } from '../utils/packingEngine.js';
import { newId } from '../utils/crypto.js';

export async function getPackingList(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    let list = await storage.findPackingList(trip.id);
    if (!list) {
      const items = generatePackingChecklist(trip);
      list = await storage.upsertPackingList(req.userId, trip.id, items);
    }
    res.json({ packingList: list });
  } catch (err) {
    next(err);
  }
}

export async function regeneratePackingList(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const items = generatePackingChecklist(trip);
    const list = await storage.upsertPackingList(req.userId, trip.id, items);
    res.json({ packingList: list });
  } catch (err) {
    next(err);
  }
}

export async function updatePackingList(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const { items } = req.validated;
    const sanitized = items.map((i) => ({
      id: i.id || newId('pack'),
      label: String(i.label).trim().slice(0, 120),
      category: String(i.category || 'Custom').trim().slice(0, 40),
      reason: String(i.reason || '').trim().slice(0, 140),
      essential: Boolean(i.essential),
      checked: Boolean(i.checked),
    }));
    const list = await storage.upsertPackingList(req.userId, trip.id, sanitized);
    res.json({ packingList: list });
  } catch (err) {
    next(err);
  }
}
