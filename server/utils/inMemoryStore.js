import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { hashPassword, newId } from './crypto.js';
import { generateItineraryForTrip, pickHotelForDestination } from './itineraryEngine.js';
import { calculateTripBudget } from './budgetEngine.js';
import { generatePackingChecklist } from './packingEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Use writable temp directory on serverless platforms (e.g., Vercel) where repo fs is read-only
const DB_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), 'trippilot-demo-db.json')
  : path.join(__dirname, '..', 'data', 'demo-db.json');

let state = {
  users: [],
  trips: [],
  conversations: [],
  packingLists: [],
};

let initialized = false;

function persist() {
  try {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('[DemoDB] Unable to persist to disk:', err.message);
  }
}

export async function initDemoStore() {
  if (initialized) return state;
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users)) {
        state = parsed;
        initialized = true;
        return state;
      }
    } catch {
      console.warn('[DemoDB] Corrupted demo-db.json, recreating seed data.');
    }
  }

  // Seed a realistic demo account + two curated trips for instant hackathon evaluation
  const demoUserId = 'user_demo_trippilot';
  const passwordHash = await hashPassword('Demo@1234');
  state.users.push({
    id: demoUserId,
    name: 'Aarav Sharma',
    email: 'demo@trippilot.ai',
    passwordHash,
    homeCity: 'Bengaluru',
    travelStyle: 'Moderate',
    interests: ['History', 'Food', 'Nature', 'Beaches'],
    bio: 'Product designer exploring heritage cities and coastal escapes across India.',
    createdAt: new Date().toISOString(),
  });

  // Sample Trip 1: Upcoming Jaipur Trip (intentionally slightly over-budget to showcase Budget Rescue Mode!)
  const jaipurStart = '2026-12-26';
  const jaipurEnd = '2026-12-29';
  const { dest: jaipurDest, itinerary: jaipurItin } = generateItineraryForTrip({
    destination: 'Jaipur',
    startDate: jaipurStart,
    durationDays: 4,
    interests: ['History', 'Food', 'Shopping'],
    travelStyle: 'Moderate',
  });
  // Add a simulated rain alert on Day 2 so Smart Plan Adjustment is immediately compelling!
  jaipurItin[1].weatherSummary = {
    condition: 'Scattered Showers Expected',
    tempC: 21,
    rainChance: 72,
    alert: 'Heavy afternoon rain likely — consider indoor swaps.',
    source: 'demo-seasonal',
  };
  const jaipurHotel = pickHotelForDestination(jaipurDest, 'Moderate');
  const jaipurBudget = 32000;
  const jaipurExpenses = calculateTripBudget({
    budget: jaipurBudget,
    travellers: 2,
    durationDays: 4,
    travelStyle: 'Moderate',
    transportPreference: 'Flight',
    hotel: jaipurHotel,
    itinerary: jaipurItin,
    country: jaipurDest.country,
    origin: 'Bengaluru',
    destination: 'Jaipur',
  });

  const trip1 = {
    id: 'trip_demo_jaipur',
    userId: demoUserId,
    title: 'Royal Jaipur Escape',
    origin: 'Bengaluru',
    destination: 'Jaipur',
    destinationSlug: jaipurDest.slug,
    country: jaipurDest.country,
    heroImage: jaipurDest.heroImage,
    startDate: jaipurStart,
    endDate: jaipurEnd,
    durationDays: 4,
    travellers: 2,
    budget: jaipurBudget,
    currency: 'INR',
    travelStyle: 'Moderate',
    interests: ['History', 'Food', 'Shopping'],
    transportPreference: 'Flight',
    accommodationPreference: 'Heritage Haveli / Boutique Hotel',
    hotel: jaipurHotel,
    coordinates: { lat: jaipurDest.lat, lng: jaipurDest.lng },
    itinerary: jaipurItin,
    expenses: jaipurExpenses,
    status: 'Upcoming',
    dataSource: 'demo-estimate',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Sample Trip 2: Completed Goa Trip for Travel History
  const goaStart = '2026-10-10';
  const goaEnd = '2026-10-13';
  const { dest: goaDest, itinerary: goaItin } = generateItineraryForTrip({
    destination: 'Goa',
    startDate: goaStart,
    durationDays: 4,
    interests: ['Beaches', 'Food', 'Adventure'],
    travelStyle: 'Budget',
  });
  const goaHotel = pickHotelForDestination(goaDest, 'Budget');
  const goaBudget = 28000;
  const goaExpenses = calculateTripBudget({
    budget: goaBudget,
    travellers: 2,
    durationDays: 4,
    travelStyle: 'Budget',
    transportPreference: 'Train',
    hotel: goaHotel,
    itinerary: goaItin,
    country: goaDest.country,
    origin: 'Bengaluru',
    destination: 'Goa',
  });

  const trip2 = {
    id: 'trip_demo_goa',
    userId: demoUserId,
    title: 'Coastal Goa Getaway',
    origin: 'Bengaluru',
    destination: 'Goa',
    destinationSlug: goaDest.slug,
    country: goaDest.country,
    heroImage: goaDest.heroImage,
    startDate: goaStart,
    endDate: goaEnd,
    durationDays: 4,
    travellers: 2,
    budget: goaBudget,
    currency: 'INR',
    travelStyle: 'Budget',
    interests: ['Beaches', 'Food', 'Adventure'],
    transportPreference: 'Train',
    accommodationPreference: 'Beach Hostel / Villa',
    hotel: goaHotel,
    coordinates: { lat: goaDest.lat, lng: goaDest.lng },
    itinerary: goaItin,
    expenses: goaExpenses,
    status: 'Completed',
    dataSource: 'demo-estimate',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  state.trips.push(trip1, trip2);

  // Seed packing lists
  const pack1Items = generatePackingChecklist(trip1);
  pack1Items[0].checked = true;
  pack1Items[1].checked = true;
  state.packingLists.push({
    id: newId('plist'),
    tripId: trip1.id,
    userId: demoUserId,
    items: pack1Items,
    completionPercent: Math.round((2 / pack1Items.length) * 100),
    updatedAt: new Date().toISOString(),
  });

  const pack2Items = generatePackingChecklist(trip2).map((i) => ({ ...i, checked: true }));
  state.packingLists.push({
    id: newId('plist'),
    tripId: trip2.id,
    userId: demoUserId,
    items: pack2Items,
    completionPercent: 100,
    updatedAt: new Date().toISOString(),
  });

  // Seed welcome assistant conversation
  state.conversations.push({
    id: newId('conv'),
    userId: demoUserId,
    tripId: trip1.id,
    messages: [
      {
        id: newId('msg'),
        role: 'assistant',
        content:
          "Welcome to your Royal Jaipur Escape! I noticed two actionable insights right away:\n\n1. **Budget Alert**: Your estimated total exceeds ₹32,000 primarily due to return flights and boutique lodging. Ask me *\"Can I reduce my budget?\"* to launch **Budget Rescue Mode**.\n2. **Weather Watch**: Day 2 shows a 72% chance of afternoon showers (demo forecast). Ask *\"What if it rains tomorrow?\"* for an indoor-safe swap proposal.",
        timestamp: new Date().toISOString(),
        source: 'demo-rule-agent',
        actions: ['Budget Rescue Mode', 'Rain Swap Suggestion'],
        proposal: null,
      },
    ],
    updatedAt: new Date().toISOString(),
  });

  initialized = true;
  persist();
  return state;
}

export const demoStore = {
  getUsers: () => state.users,
  findUserByEmail: (email) => state.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()),
  findUserById: (id) => state.users.find((u) => u.id === id),
  createUser: (userData) => {
    const user = { id: newId('user'), ...userData, createdAt: new Date().toISOString() };
    state.users.push(user);
    persist();
    return user;
  },
  updateUser: (id, patch) => {
    const idx = state.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    state.users[idx] = { ...state.users[idx], ...patch, updatedAt: new Date().toISOString() };
    persist();
    return state.users[idx];
  },

  getTripsByUser: (userId) =>
    state.trips.filter((t) => t.userId === userId).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')),
  findTripById: (id) => state.trips.find((t) => t.id === id) || null,
  createTrip: (tripData) => {
    const now = new Date().toISOString();
    const trip = { id: newId('trip'), ...tripData, createdAt: now, updatedAt: now };
    state.trips.unshift(trip);
    persist();
    return trip;
  },
  updateTrip: (id, patch) => {
    const idx = state.trips.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    state.trips[idx] = { ...state.trips[idx], ...patch, updatedAt: new Date().toISOString() };
    persist();
    return state.trips[idx];
  },
  deleteTrip: (id) => {
    const idx = state.trips.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    state.trips.splice(idx, 1);
    state.conversations = state.conversations.filter((c) => c.tripId !== id);
    state.packingLists = state.packingLists.filter((p) => p.tripId !== id);
    persist();
    return true;
  },

  findConversation: (userId, tripId) =>
    state.conversations.find((c) => c.userId === userId && c.tripId === tripId) || null,
  upsertConversation: (userId, tripId, messages) => {
    const existing = state.conversations.find((c) => c.userId === userId && c.tripId === tripId);
    if (existing) {
      existing.messages = messages;
      existing.updatedAt = new Date().toISOString();
      persist();
      return existing;
    }
    const created = {
      id: newId('conv'),
      userId,
      tripId,
      messages,
      updatedAt: new Date().toISOString(),
    };
    state.conversations.push(created);
    persist();
    return created;
  },

  findPackingList: (tripId) => state.packingLists.find((p) => p.tripId === tripId) || null,
  upsertPackingList: (userId, tripId, items) => {
    const total = items.length || 1;
    const checked = items.filter((i) => i.checked).length;
    const completionPercent = Math.round((checked / total) * 100);
    const existing = state.packingLists.find((p) => p.tripId === tripId);
    if (existing) {
      existing.items = items;
      existing.completionPercent = completionPercent;
      existing.updatedAt = new Date().toISOString();
      persist();
      return existing;
    }
    const created = {
      id: newId('plist'),
      userId,
      tripId,
      items,
      completionPercent,
      updatedAt: new Date().toISOString(),
    };
    state.packingLists.push(created);
    persist();
    return created;
  },
};
