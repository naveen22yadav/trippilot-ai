import { findDestination, buildFallbackDestination } from '../data/destinations.js';
import { newId } from './crypto.js';
import { calculateTripBudget, recalcDayCost } from './budgetEngine.js';

const SLOTS = ['Morning', 'Afternoon', 'Evening'];

const DAY_THEMES = [
  'Iconic Landmarks & First Impressions',
  'Culture, Heritage & Local Flavours',
  'Hidden Gems & Scenic Escapes',
  'Slow Exploration & Artisan Trails',
  'Adventure & Sunset Highlights',
  'Local Markets & Farewell Experiences',
];

export function addDays(dateStr, offset) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + offset);
    return fallback.toISOString().slice(0, 10);
  }
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function diffDaysInclusive(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 3;
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(30, diff));
}

function scoreAttraction(att, preferredInterests = [], slot) {
  let score = 0;
  if (att.slot === slot) score += 3;
  if (preferredInterests.includes(att.category)) score += 4;
  return score;
}

function formatActivity(att, slot, styleMultiplier = 1) {
  const baseCost = Math.max(0, Number(att.cost) || 0);
  const adjustedCost = baseCost === 0 ? 0 : Math.round(baseCost * styleMultiplier);
  return {
    id: newId('act'),
    slot,
    title: att.title,
    description: att.description || `Explore ${att.title} at a relaxed pace.`,
    location: att.title,
    category: att.category || 'Sightseeing',
    durationHours: att.durationHours || 2,
    estimatedCost: adjustedCost,
    transport: att.transport || 'Auto / Cab',
    mealSuggestion: att.mealSuggestion || 'Local popular café nearby',
    isIndoor: Boolean(att.isIndoor),
    lat: att.lat || 0,
    lng: att.lng || 0,
    notes: att.isIndoor ? 'Indoor-friendly option' : 'Outdoor experience — check weather',
  };
}

export function getStyleMultiplier(travelStyle) {
  if (travelStyle === 'Budget') return 0.75;
  if (travelStyle === 'Luxury') return 1.65;
  return 1;
}

export function pickHotelForDestination(dest, travelStyle = 'Moderate') {
  return dest.hotels?.[travelStyle] || dest.hotels?.Moderate || {
    name: `${dest.name} Boutique Stay`,
    tier: travelStyle,
    pricePerNight: travelStyle === 'Budget' ? 1400 : travelStyle === 'Luxury' ? 14000 : 4200,
    area: 'Central District',
    lat: dest.lat,
    lng: dest.lng,
  };
}

export function generateItineraryForTrip({
  destination,
  startDate,
  durationDays,
  interests = [],
  travelStyle = 'Moderate',
  weatherForecast = [],
}) {
  const dest = findDestination(destination) || buildFallbackDestination(destination);
  const pool = [...dest.attractions];
  const usedTitles = new Set();
  const multiplier = getStyleMultiplier(travelStyle);

  const itinerary = [];
  for (let i = 0; i < durationDays; i++) {
    const dayNum = i + 1;
    const date = addDays(startDate, i);
    const dayWeather = weatherForecast[i] || {
      condition: dest.weatherProfile?.condition || 'Pleasant',
      tempC: dest.weatherProfile?.tempC || 24,
      rainChance: dest.weatherProfile?.rainChance || 15,
      alert: null,
      source: 'demo-seasonal',
    };

    const activities = [];
    for (const slot of SLOTS) {
      const candidates = pool
        .filter((a) => !usedTitles.has(a.title))
        .sort((a, b) => {
          const sa = scoreAttraction(a, interests, slot) + (dayWeather.rainChance >= 65 && a.isIndoor ? 5 : 0);
          const sb = scoreAttraction(b, interests, slot) + (dayWeather.rainChance >= 65 && b.isIndoor ? 5 : 0);
          return sb - sa;
        });

      let chosen = candidates[0];
      if (!chosen) {
        // Recycle destination attractions with fresh contextual spin for longer trips
        const recycled = pool.filter((a) => a.slot === slot);
        const pick = recycled[i % Math.max(1, recycled.length)] || pool[i % pool.length];
        chosen = {
          ...pick,
          title: `Revisit & Hidden Corners near ${pick.title.split(' ')[0]}`,
          description: `Relaxed second exploration with café stops, photography, and local artisan discoveries.`,
          cost: Math.round((pick.cost || 200) * 0.6),
        };
      } else {
        usedTitles.add(chosen.title);
      }
      activities.push(formatActivity(chosen, slot, multiplier));
    }

    const dayPlan = recalcDayCost({
      day: dayNum,
      date,
      theme: DAY_THEMES[i % DAY_THEMES.length],
      weatherSummary: dayWeather,
      activities,
    });
    itinerary.push(dayPlan);
  }

  return { dest, itinerary };
}

export function regenerateSingleDay(trip, dayNumber, weatherForecast = []) {
  const dest = findDestination(trip.destination) || buildFallbackDestination(trip.destination);
  const multiplier = getStyleMultiplier(trip.travelStyle);
  const existingTitles = new Set(
    trip.itinerary
      .filter((d) => d.day !== dayNumber)
      .flatMap((d) => d.activities.map((a) => a.title))
  );

  const targetDay = trip.itinerary.find((d) => d.day === dayNumber);
  if (!targetDay) return trip.itinerary;

  const currentTitles = new Set(targetDay.activities.map((a) => a.title));
  const freshActivities = SLOTS.map((slot, idx) => {
    const candidates = dest.attractions.filter(
      (a) => !currentTitles.has(a.title) && !existingTitles.has(a.title)
    );
    const pool = candidates.length > 0 ? candidates : dest.attractions.filter((a) => !currentTitles.has(a.title));
    const pick =
      pool.sort((a, b) => scoreAttraction(b, trip.interests, slot) - scoreAttraction(a, trip.interests, slot))[0] ||
      dest.attractions[idx % dest.attractions.length];
    currentTitles.add(pick.title);
    return formatActivity(pick, slot, multiplier);
  });

  const dayWeather = weatherForecast[dayNumber - 1] || targetDay.weatherSummary;
  return trip.itinerary.map((d) =>
    d.day === dayNumber
      ? recalcDayCost({
          ...d,
          theme: 'Freshly Curated Alternative Plan',
          weatherSummary: dayWeather,
          activities: freshActivities,
        })
      : d
  );
}

/**
 * Builds a Smart Plan Adjustment proposal for Weather Alerts without mutating the saved trip.
 */
export function buildWeatherAdjustmentProposal(trip, affectedDayNumber = null) {
  const dest = findDestination(trip.destination) || buildFallbackDestination(trip.destination);
  const indoorPool = dest.attractions.filter((a) => a.isIndoor);
  const multiplier = getStyleMultiplier(trip.travelStyle);

  const targetDayNum =
    affectedDayNumber ||
    trip.itinerary.find((d) => (d.weatherSummary?.rainChance || 0) >= 60)?.day ||
    Math.min(2, trip.itinerary.length);

  const usedAlready = new Set(
    trip.itinerary.flatMap((d) => d.activities.map((a) => a.title))
  );

  const changes = [];
  const nextItinerary = trip.itinerary.map((day) => {
    if (day.day !== targetDayNum) return day;

    const updatedActivities = day.activities.map((act, idx) => {
      if (act.isIndoor) return act;

      const replacementSource =
        indoorPool.find((a) => !usedAlready.has(a.title)) ||
        indoorPool[idx % Math.max(1, indoorPool.length)] || {
          title: `${dest.name} Heritage Museum & Artisan Café`,
          category: 'History',
          isIndoor: true,
          durationHours: 2,
          cost: 250,
          lat: dest.lat + 0.005,
          lng: dest.lng - 0.004,
          transport: 'Covered Cab',
          mealSuggestion: 'Warm regional lunch & masala chai indoors',
          description: 'Weather-safe indoor cultural exploration paired with local artisan tasting.',
        };

      usedAlready.add(replacementSource.title);
      const nextAct = formatActivity(replacementSource, act.slot, multiplier);
      nextAct.notes = `Swapped automatically for rain protection (replaces "${act.title}")`;

      changes.push({
        day: day.day,
        slot: act.slot,
        before: act.title,
        after: nextAct.title,
        costDelta: nextAct.estimatedCost - act.estimatedCost,
        reason: 'Heavy rain risk detected for outdoor activity; replaced with indoor experience.',
      });
      return nextAct;
    });

    return recalcDayCost({
      ...day,
      weatherSummary: {
        ...day.weatherSummary,
        condition: 'Rain Alert — Plan Adjusted',
        rainChance: Math.max(75, day.weatherSummary?.rainChance || 75),
        alert: 'Weather-smart indoor swap prepared',
      },
      activities: updatedActivities,
    });
  });

  const nextExpenses = calculateTripBudget({
    ...trip,
    itinerary: nextItinerary,
  });

  return {
    type: 'weather-adjustment',
    title: `Rain-Safe Plan for Day ${targetDayNum}`,
    summary:
      changes.length > 0
        ? `Identified ${changes.length} outdoor activity/activities on Day ${targetDayNum} vulnerable to rain and replaced them with indoor cultural alternatives.`
        : `Day ${targetDayNum} is already mostly indoor — only minor comfort guidance added.`,
    changes,
    budgetDelta: nextExpenses.total - (trip.expenses?.total || 0),
    proposedPatch: {
      itinerary: nextItinerary,
      expenses: nextExpenses,
    },
    currentTotal: trip.expenses?.total || 0,
    proposedTotal: nextExpenses.total,
  };
}

/**
 * Builds a Budget Rescue Mode proposal (reduces hotel tier, optimizes transport, trims costly activities).
 */
export function buildBudgetRescueProposal(trip, targetBudget = null) {
  const dest = findDestination(trip.destination) || buildFallbackDestination(trip.destination);
  const newBudget = targetBudget ? Number(targetBudget) : Number(trip.budget);
  const newStyle = trip.travelStyle === 'Luxury' ? 'Moderate' : 'Budget';
  const newHotel = pickHotelForDestination(dest, newStyle);
  const newTransport =
    trip.transportPreference === 'Flight' && trip.country === 'India'
      ? 'Train'
      : trip.transportPreference === 'Car'
        ? 'Train'
        : trip.transportPreference === 'Flexible'
          ? 'Bus'
          : trip.transportPreference;

  const changes = [];
  if (trip.hotel?.name !== newHotel.name) {
    changes.push({
      day: 'All',
      slot: 'Stay',
      before: `${trip.hotel?.name || 'Current stay'} (₹${(trip.hotel?.pricePerNight || 0).toLocaleString('en-IN')}/night)`,
      after: `${newHotel.name} (₹${newHotel.pricePerNight.toLocaleString('en-IN')}/night)`,
      costDelta: (newHotel.pricePerNight - (trip.hotel?.pricePerNight || 0)) * Math.max(1, trip.durationDays - 1),
      reason: 'Biggest savings opportunity with high traveller reviews.',
    });
  }
  if (trip.transportPreference !== newTransport) {
    changes.push({
      day: 'All',
      slot: 'Transport',
      before: trip.transportPreference,
      after: newTransport,
      costDelta: -Math.round((trip.expenses?.transportation || 0) * 0.35),
      reason: 'Lower intercity travel cost while keeping reliable timing.',
    });
  }

  const nextItinerary = trip.itinerary.map((day) => {
    const updatedActivities = day.activities.map((act) => {
      if (act.estimatedCost >= 900) {
        const lowerCost = Math.round(act.estimatedCost * 0.45);
        changes.push({
          day: day.day,
          slot: act.slot,
          before: `${act.title} (₹${act.estimatedCost})`,
          after: `Budget-friendly self-guided ${act.title} (₹${lowerCost})`,
          costDelta: lowerCost - act.estimatedCost,
          reason: 'Replaces high-ticket guided package with self-guided option.',
        });
        return {
          ...act,
          estimatedCost: lowerCost,
          notes: 'Budget Rescue Mode: self-guided or public entry pass',
        };
      }
      return act;
    });
    return recalcDayCost({ ...day, activities: updatedActivities });
  });

  const nextExpenses = calculateTripBudget({
    ...trip,
    budget: newBudget,
    travelStyle: newStyle,
    transportPreference: newTransport,
    hotel: newHotel,
    itinerary: nextItinerary,
  });

  const savings = (trip.expenses?.total || 0) - nextExpenses.total;
  return {
    type: 'budget-rescue',
    title: 'Budget Rescue Mode Plan',
    summary: `Identified high-cost items and built an optimized ${newStyle} plan estimated to save ₹${Math.max(0, savings).toLocaleString('en-IN')} (${nextExpenses.overBudget ? 'closer to' : 'within'} your ₹${newBudget.toLocaleString('en-IN')} budget).`,
    changes,
    budgetDelta: nextExpenses.total - (trip.expenses?.total || 0),
    currentTotal: trip.expenses?.total || 0,
    proposedTotal: nextExpenses.total,
    proposedPatch: {
      budget: newBudget,
      travelStyle: newStyle,
      transportPreference: newTransport,
      hotel: newHotel,
      itinerary: nextItinerary,
      expenses: nextExpenses,
    },
  };
}

/**
 * What-If simulator: extend/reduce days, switch transport, adjust budget, or switch destination.
 */
export function buildWhatIfProposal(trip, scenario = {}) {
  const targetDays = scenario.days
    ? Math.max(1, Math.min(14, Number(scenario.days)))
    : trip.durationDays;
  const targetTransport = scenario.transportPreference || trip.transportPreference;
  const targetBudget = scenario.budget ? Math.max(1000, Number(scenario.budget)) : trip.budget;
  const targetDestination = scenario.destination || trip.destination;
  const targetStyle = scenario.travelStyle || trip.travelStyle;

  const destinationChanged = targetDestination.toLowerCase() !== trip.destination.toLowerCase();
  const daysChanged = targetDays !== trip.durationDays;

  let nextDest = findDestination(targetDestination) || buildFallbackDestination(targetDestination);
  let nextItinerary = trip.itinerary;
  let nextHotel = destinationChanged || targetStyle !== trip.travelStyle
    ? pickHotelForDestination(nextDest, targetStyle)
    : trip.hotel;

  if (destinationChanged) {
    nextItinerary = generateItineraryForTrip({
      destination: targetDestination,
      startDate: trip.startDate,
      durationDays: targetDays,
      interests: trip.interests,
      travelStyle: targetStyle,
    }).itinerary;
  } else if (daysChanged) {
    if (targetDays > trip.durationDays) {
      const existingTitles = new Set(trip.itinerary.flatMap((d) => d.activities.map((a) => a.title)));
      const multiplier = getStyleMultiplier(targetStyle);
      const extraDays = [];
      for (let d = trip.durationDays + 1; d <= targetDays; d++) {
        const acts = SLOTS.map((slot, idx) => {
          const cand =
            nextDest.attractions.find((a) => !existingTitles.has(a.title) && a.slot === slot) ||
            nextDest.attractions.find((a) => !existingTitles.has(a.title)) ||
            nextDest.attractions[(d + idx) % nextDest.attractions.length];
          existingTitles.add(cand.title);
          return formatActivity(cand, slot, multiplier);
        });
        extraDays.push(
          recalcDayCost({
            day: d,
            date: addDays(trip.startDate, d - 1),
            theme: DAY_THEMES[(d - 1) % DAY_THEMES.length],
            weatherSummary: {
              condition: nextDest.weatherProfile?.condition || 'Pleasant',
              tempC: nextDest.weatherProfile?.tempC || 24,
              rainChance: nextDest.weatherProfile?.rainChance || 18,
              source: 'demo-seasonal',
            },
            activities: acts,
          })
        );
      }
      nextItinerary = [...trip.itinerary, ...extraDays];
    } else {
      nextItinerary = trip.itinerary.slice(0, targetDays);
    }
  }

  const nextEndDate = addDays(trip.startDate, targetDays - 1);
  const nextExpenses = calculateTripBudget({
    budget: targetBudget,
    travellers: trip.travellers,
    durationDays: targetDays,
    travelStyle: targetStyle,
    transportPreference: targetTransport,
    hotel: nextHotel,
    itinerary: nextItinerary,
    country: nextDest.country,
    origin: trip.origin,
    destination: nextDest.name,
  });

  const changes = [];
  if (destinationChanged) {
    changes.push({ day: 'Trip', slot: 'Destination', before: trip.destination, after: nextDest.name, costDelta: 0, reason: 'Full itinerary & hotel swapped for new destination.' });
  }
  if (daysChanged) {
    changes.push({
      day: 'Trip',
      slot: 'Duration',
      before: `${trip.durationDays} days`,
      after: `${targetDays} days`,
      costDelta: nextExpenses.total - (trip.expenses?.total || 0),
      reason: targetDays > trip.durationDays ? `Added ${targetDays - trip.durationDays} new day(s) with curated stops.` : `Trimmed to ${targetDays} days and recalculated costs.`,
    });
  }
  if (targetTransport !== trip.transportPreference) {
    changes.push({ day: 'Trip', slot: 'Transport', before: trip.transportPreference, after: targetTransport, costDelta: nextExpenses.transportation - (trip.expenses?.transportation || 0), reason: 'Recalculated intercity round-trip transport estimate.' });
  }
  if (targetBudget !== trip.budget) {
    changes.push({ day: 'Trip', slot: 'Budget Cap', before: `₹${trip.budget.toLocaleString('en-IN')}`, after: `₹${targetBudget.toLocaleString('en-IN')}`, costDelta: 0, reason: 'Updated utilization % and over-budget checks.' });
  }

  return {
    type: 'what-if',
    title: 'What-If Scenario Preview',
    summary: `Simulated your changes: estimated total shifts from ₹${(trip.expenses?.total || 0).toLocaleString('en-IN')} to ₹${nextExpenses.total.toLocaleString('en-IN')}. Review and approve to apply.`,
    changes,
    budgetDelta: nextExpenses.total - (trip.expenses?.total || 0),
    currentTotal: trip.expenses?.total || 0,
    proposedTotal: nextExpenses.total,
    proposedPatch: {
      destination: nextDest.name,
      destinationSlug: nextDest.slug,
      country: nextDest.country,
      heroImage: nextDest.heroImage,
      coordinates: { lat: nextDest.lat, lng: nextDest.lng },
      endDate: nextEndDate,
      durationDays: targetDays,
      budget: targetBudget,
      travelStyle: targetStyle,
      transportPreference: targetTransport,
      hotel: nextHotel,
      itinerary: nextItinerary,
      expenses: nextExpenses,
    },
  };
}
