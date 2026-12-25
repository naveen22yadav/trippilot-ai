import { storage } from '../services/storageService.js';
import { getWeatherForecast } from '../services/weatherService.js';
import {
  generateItineraryForTrip,
  regenerateSingleDay,
  pickHotelForDestination,
  diffDaysInclusive,
} from '../utils/itineraryEngine.js';
import { calculateTripBudget, recalcDayCost } from '../utils/budgetEngine.js';
import { generatePackingChecklist } from '../utils/packingEngine.js';
import { DESTINATIONS, findDestination } from '../data/destinations.js';
import { haversineKm, estimateTravelMinutes } from '../utils/haversine.js';

function attachRouteMetrics(trip) {
  if (!trip) return trip;
  const routePoints = [];
  if (trip.hotel?.lat && trip.hotel?.lng) {
    routePoints.push({
      kind: 'hotel',
      label: trip.hotel.name,
      sublabel: `${trip.hotel.tier} Stay • ₹${(trip.hotel.pricePerNight || 0).toLocaleString('en-IN')}/night`,
      lat: trip.hotel.lat,
      lng: trip.hotel.lng,
      day: 0,
    });
  }
  for (const day of trip.itinerary || []) {
    for (const act of day.activities || []) {
      if (act.lat && act.lng) {
        routePoints.push({
          kind: 'activity',
          id: act.id,
          label: act.title,
          sublabel: `Day ${day.day} • ${act.slot} • ${act.durationHours}h • ₹${act.estimatedCost.toLocaleString('en-IN')}`,
          category: act.category,
          isIndoor: act.isIndoor,
          description: act.description,
          transport: act.transport,
          mealSuggestion: act.mealSuggestion,
          lat: act.lat,
          lng: act.lng,
          day: day.day,
          slot: act.slot,
        });
      }
    }
  }
  const segments = [];
  for (let i = 1; i < routePoints.length; i++) {
    const from = routePoints[i - 1];
    const to = routePoints[i];
    const distanceKm = haversineKm(from.lat, from.lng, to.lat, to.lng);
    const estMinutes = estimateTravelMinutes(distanceKm, to.transport || 'Auto / Cab');
    segments.push({ from: from.label, to: to.label, distanceKm, estMinutes });
  }
  return { ...trip, mapData: { points: routePoints, segments } };
}

export async function listCatalogDestinations(_req, res) {
  const list = DESTINATIONS.map((d) => ({
    slug: d.slug,
    name: d.name,
    state: d.state,
    country: d.country,
    tagline: d.tagline,
    description: d.description,
    heroImage: d.heroImage,
    idealDays: d.idealDays,
    avgDailyCost: d.avgDailyCost,
    interests: d.interests,
    bestMonths: d.bestMonths,
    seasons: d.seasons,
    weatherProfile: d.weatherProfile,
  }));
  res.json({ destinations: list });
}

export async function listTrips(req, res, next) {
  try {
    const trips = await storage.getTripsByUser(req.userId);
    const totalEstimatedSpend = trips.reduce((sum, t) => sum + (Number(t.expenses?.total) || 0), 0);
    const upcomingCount = trips.filter((t) => t.status === 'Upcoming' || t.status === 'Planned').length;
    const completedCount = trips.filter((t) => t.status === 'Completed').length;
    res.json({
      trips,
      summary: { totalTrips: trips.length, upcomingCount, completedCount, totalEstimatedSpend },
    });
  } catch (err) {
    next(err);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.id);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    res.json({ trip: attachRouteMetrics(trip) });
  } catch (err) {
    next(err);
  }
}

export async function createTrip(req, res, next) {
  try {
    const {
      origin,
      destination,
      startDate,
      endDate,
      travellers,
      budget,
      travelStyle,
      interests,
      transportPreference,
      accommodationPreference,
      title,
    } = req.validated;

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Please provide valid departure and return dates.' });
    }
    if (end < start) {
      return res.status(400).json({ error: 'Return date cannot be earlier than departure date.' });
    }

    const durationDays = diffDaysInclusive(startDate, endDate);
    const weatherForecast = await getWeatherForecast(destination, durationDays);
    const { dest, itinerary } = generateItineraryForTrip({
      destination,
      startDate,
      durationDays,
      interests,
      travelStyle,
      weatherForecast,
    });
    const hotel = pickHotelForDestination(dest, travelStyle);
    const expenses = calculateTripBudget({
      budget,
      travellers,
      durationDays,
      travelStyle,
      transportPreference,
      hotel,
      itinerary,
      country: dest.country,
      origin,
      destination: dest.name,
    });

    const trip = await storage.createTrip({
      userId: req.userId,
      title: title?.trim() || `${dest.name} ${travelStyle} Journey`,
      origin: origin.trim(),
      destination: dest.name,
      destinationSlug: dest.slug,
      country: dest.country,
      heroImage: dest.heroImage,
      startDate,
      endDate,
      durationDays,
      travellers,
      budget,
      currency: 'INR',
      travelStyle,
      interests,
      transportPreference,
      accommodationPreference: accommodationPreference || `${travelStyle} Stay`,
      hotel,
      coordinates: { lat: dest.lat, lng: dest.lng },
      itinerary,
      expenses,
      status: 'Upcoming',
      dataSource: weatherForecast[0]?.source === 'openweathermap-live' ? 'hybrid-live-weather' : 'demo-estimate',
    });

    // Auto-seed packing checklist for immediate usefulness
    const packingItems = generatePackingChecklist(trip);
    await storage.upsertPackingList(req.userId, trip.id, packingItems);

    res.status(201).json({ trip: attachRouteMetrics(trip) });
  } catch (err) {
    next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.id);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const patch = { ...req.validated };
    if (patch.itinerary) {
      patch.itinerary = patch.itinerary.map(recalcDayCost);
    }
    const merged = { ...trip, ...patch };
    patch.expenses = calculateTripBudget({
      budget: merged.budget,
      travellers: merged.travellers,
      durationDays: merged.durationDays,
      travelStyle: merged.travelStyle,
      transportPreference: merged.transportPreference,
      hotel: merged.hotel,
      itinerary: merged.itinerary,
      country: merged.country,
      origin: merged.origin,
      destination: merged.destination,
    });

    const updated = await storage.updateTrip(trip.id, patch);
    res.json({ trip: attachRouteMetrics(updated) });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.id);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    await storage.deleteTrip(trip.id);
    res.json({ success: true, id: trip.id });
  } catch (err) {
    next(err);
  }
}

export async function regenerateTripItinerary(req, res, next) {
  try {
    const trip = await storage.findTripById(req.params.id);
    if (!trip || trip.userId !== req.userId) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const dayNumber = req.body?.day ? Number(req.body.day) : null;
    const weatherForecast = await getWeatherForecast(trip.destination, trip.durationDays);

    let nextItinerary;
    if (dayNumber) {
      nextItinerary = regenerateSingleDay(trip, dayNumber, weatherForecast);
    } else {
      nextItinerary = generateItineraryForTrip({
        destination: trip.destination,
        startDate: trip.startDate,
        durationDays: trip.durationDays,
        interests: trip.interests,
        travelStyle: trip.travelStyle,
        weatherForecast,
      }).itinerary;
    }

    const expenses = calculateTripBudget({
      ...trip,
      itinerary: nextItinerary,
    });

    const updated = await storage.updateTrip(trip.id, { itinerary: nextItinerary, expenses });
    res.json({ trip: attachRouteMetrics(updated) });
  } catch (err) {
    next(err);
  }
}

export async function recalculateBudget(req, res, next) {
  try {
    const {
      budget,
      travellers,
      durationDays,
      travelStyle,
      transportPreference,
      destination,
      origin,
      itinerary,
    } = req.validated;
    const dest = destination ? findDestination(destination) : null;
    const hotel = dest ? pickHotelForDestination(dest, travelStyle) : null;
    const breakdown = calculateTripBudget({
      budget,
      travellers,
      durationDays,
      travelStyle,
      transportPreference,
      hotel,
      itinerary: itinerary || [],
      country: dest?.country || 'India',
      origin,
      destination,
    });
    res.json({ expenses: breakdown });
  } catch (err) {
    next(err);
  }
}
