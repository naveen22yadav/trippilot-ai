import { storage } from '../services/storageService.js';
import { recommendDestinations, runTravelAssistant } from '../services/aiService.js';
import {
  buildBudgetRescueProposal,
  buildWeatherAdjustmentProposal,
  buildWhatIfProposal,
} from '../utils/itineraryEngine.js';
import { newId } from '../utils/crypto.js';
import { getCapabilities } from '../config/env.js';

export async function getRecommendations(req, res, next) {
  try {
    const result = await recommendDestinations(req.validated);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getConversation(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const conv = await storage.findConversation(req.userId, trip.id);
    if (conv) {
      return res.json({ messages: conv.messages || [] });
    }
    const welcome = {
      id: newId('msg'),
      role: 'assistant',
      content: `Hi! I'm your **TripPilot AI** agent managing **${trip.title}** (${trip.durationDays} days, ₹${(trip.expenses?.total || 0).toLocaleString('en-IN')} est. vs ₹${trip.budget.toLocaleString('en-IN')} budget).\n\nI can inspect your plan, run tools, and propose edits you approve:\n- *"What should I visit on day two?"*\n- *"Can I reduce my budget?"*\n- *"What if it rains tomorrow?"*\n- *"Change transport to train"*\n- *"Add one more day to my trip"*`,
      timestamp: new Date().toISOString(),
      source: getCapabilities().ai,
      actions: ['Trip Context Loaded'],
      proposal: null,
    };
    await storage.upsertConversation(req.userId, trip.id, [welcome]);
    res.json({ messages: [welcome] });
  } catch (err) {
    next(err);
  }
}

export async function sendAssistantMessage(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const { message } = req.validated;
    const conv = (await storage.findConversation(req.userId, trip.id)) || { messages: [] };
    const existingMessages = [...(conv.messages || [])];

    const userMsg = {
      id: newId('msg'),
      role: 'user',
      content: message.trim(),
      timestamp: new Date().toISOString(),
    };

    const result = await runTravelAssistant({ trip, message: message.trim() });

    const assistantMsg = {
      id: newId('msg'),
      role: 'assistant',
      content: result.reply,
      timestamp: new Date().toISOString(),
      source: result.source,
      actions: result.actions || [],
      proposal: result.proposal || null,
    };

    const updatedMessages = [...existingMessages, userMsg, assistantMsg].slice(-50);
    await storage.upsertConversation(req.userId, trip.id, updatedMessages);

    res.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      messages: updatedMessages,
    });
  } catch (err) {
    next(err);
  }
}

export async function generateSmartProposal(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const { mode, day, targetBudget, days, transportPreference, destination, travelStyle } = req.validated;

    let proposal;
    if (mode === 'weather') {
      proposal = buildWeatherAdjustmentProposal(trip, day ? Number(day) : null);
    } else if (mode === 'budget-rescue') {
      proposal = buildBudgetRescueProposal(trip, targetBudget ? Number(targetBudget) : null);
    } else {
      proposal = buildWhatIfProposal(trip, {
        days,
        transportPreference,
        budget: targetBudget,
        destination,
        travelStyle,
      });
    }
    res.json({ proposal });
  } catch (err) {
    next(err);
  }
}

export async function applyProposal(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.tripId);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const { proposedPatch } = req.validated;
    if (!proposedPatch || typeof proposedPatch !== 'object') {
      return res.status(400).json({ error: 'Invalid proposal payload.' });
    }

    const allowedKeys = [
      'destination',
      'destinationSlug',
      'country',
      'heroImage',
      'coordinates',
      'endDate',
      'durationDays',
      'budget',
      'travelStyle',
      'transportPreference',
      'hotel',
      'itinerary',
      'expenses',
    ];
    const safePatch = {};
    for (const key of allowedKeys) {
      if (proposedPatch[key] !== undefined) {
        safePatch[key] = proposedPatch[key];
      }
    }

    const updated = await storage.updateTrip(trip.id, safePatch);

    // Log confirmation inside conversation history if one exists
    const conv = await storage.findConversation(req.userId, trip.id);
    if (conv) {
      const nextMsgs = [
        ...(conv.messages || []),
        {
          id: newId('msg'),
          role: 'assistant',
          content: `Proposal approved and saved! Your **${updated.destination}** itinerary (${updated.durationDays} days, **${updated.transportPreference}**, **${updated.travelStyle}**) and INR budget (**₹${(updated.expenses?.total || 0).toLocaleString('en-IN')}** est.) are now updated.`,
          timestamp: new Date().toISOString(),
          source: 'system-action',
          actions: ['Applied Approved Changes'],
          proposal: null,
        },
      ].slice(-50);
      await storage.upsertConversation(req.userId, trip.id, nextMsgs);
    }

    res.json({ trip: updated });
  } catch (err) {
    next(err);
  }
}
