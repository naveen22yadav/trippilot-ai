const TRANSPORT_BASE_PER_PERSON = {
  Bus: 1400,
  Train: 2200,
  Car: 3600,
  Flight: 7200,
  Flexible: 3000,
};

const FOOD_PER_PERSON_PER_DAY = {
  Budget: 550,
  Moderate: 1150,
  Luxury: 2800,
};

const MISC_PER_PERSON_PER_DAY = {
  Budget: 250,
  Moderate: 550,
  Luxury: 1200,
};

export function resolveTransportBaseCost(transportPreference, travelStyle, country = 'India') {
  const isInternational = country && country.toLowerCase() !== 'india';
  if (isInternational) {
    return travelStyle === 'Luxury' ? 38000 : travelStyle === 'Budget' ? 19500 : 26500;
  }
  if (transportPreference === 'Flexible') {
    return travelStyle === 'Luxury'
      ? TRANSPORT_BASE_PER_PERSON.Flight
      : travelStyle === 'Budget'
        ? TRANSPORT_BASE_PER_PERSON.Train
        : 3200;
  }
  return TRANSPORT_BASE_PER_PERSON[transportPreference] ?? TRANSPORT_BASE_PER_PERSON.Train;
}

export function calculateTripBudget({
  budget,
  travellers = 1,
  durationDays = 3,
  travelStyle = 'Moderate',
  transportPreference = 'Flexible',
  hotel = null,
  itinerary = [],
  country = 'India',
  origin = '',
  destination = '',
}) {
  const safeTravellers = Math.max(1, Number(travellers) || 1);
  const safeDays = Math.max(1, Number(durationDays) || 1);
  const nights = Math.max(1, safeDays - 1);
  const roomsNeeded = Math.max(1, Math.ceil(safeTravellers / 2));

  // Round-trip transport cost
  const oneWayBase = resolveTransportBaseCost(transportPreference, travelStyle, country);
  const sameCityBonus =
    origin && destination && origin.trim().toLowerCase() === destination.trim().toLowerCase() ? 0.35 : 1;
  const intercityTransport = Math.round(oneWayBase * (country !== 'India' ? 1 : 1.75) * safeTravellers * sameCityBonus);
  const localTransport = Math.round(safeDays * (travelStyle === 'Luxury' ? 1800 : travelStyle === 'Budget' ? 450 : 900));
  const transportation = intercityTransport + localTransport;

  // Accommodation cost
  const fallbackNightRate = travelStyle === 'Luxury' ? 14000 : travelStyle === 'Budget' ? 1350 : 4200;
  const pricePerNight = Number(hotel?.pricePerNight) || fallbackNightRate;
  const accommodation = Math.round(pricePerNight * nights * roomsNeeded);

  // Food cost
  const dailyFood = FOOD_PER_PERSON_PER_DAY[travelStyle] ?? FOOD_PER_PERSON_PER_DAY.Moderate;
  const food = Math.round(dailyFood * safeTravellers * safeDays);

  // Activities cost derived directly from the itinerary items!
  let activityPerPersonTotal = 0;
  for (const day of itinerary) {
    for (const act of day.activities || []) {
      activityPerPersonTotal += Math.max(0, Number(act.estimatedCost) || 0);
    }
  }
  const activities = Math.round(activityPerPersonTotal * safeTravellers);

  // Miscellaneous (local SIM, tips, water, souvenirs, entry taxes)
  const dailyMisc = MISC_PER_PERSON_PER_DAY[travelStyle] ?? MISC_PER_PERSON_PER_DAY.Moderate;
  const miscellaneous = Math.round(dailyMisc * safeTravellers * safeDays);

  const subtotal = transportation + accommodation + food + activities + miscellaneous;
  const emergencyReserve = Math.round(subtotal * 0.08);
  const total = subtotal + emergencyReserve;

  const userBudget = Math.max(1000, Number(budget) || total);
  const remaining = Math.round(userBudget - total);
  const utilizationPercent = Number(((total / userBudget) * 100).toFixed(1));
  const overBudget = total > userBudget;

  // Identify expensive categories (sorted descending)
  const categoryShares = [
    { key: 'Accommodation', amount: accommodation },
    { key: 'Transportation', amount: transportation },
    { key: 'Food', amount: food },
    { key: 'Activities', amount: activities },
    { key: 'Miscellaneous', amount: miscellaneous },
  ].sort((a, b) => b.amount - a.amount);

  const expensiveCategories = categoryShares
    .filter((c) => total > 0 && c.amount / total >= 0.22)
    .map((c) => c.key);

  const suggestions = [];
  if (overBudget) {
    const excess = total - userBudget;
    if (transportPreference === 'Flight' && country === 'India') {
      const potentialSaving = Math.round((TRANSPORT_BASE_PER_PERSON.Flight - TRANSPORT_BASE_PER_PERSON.Train) * 1.75 * safeTravellers);
      suggestions.push({
        type: 'transport',
        title: 'Switch intercity travel from Flight to Train',
        saving: potentialSaving,
        description: `Overnight AC rail saves an estimated ₹${potentialSaving.toLocaleString('en-IN')} while keeping arrival times comfortable.`,
      });
    } else if (transportPreference === 'Car' || transportPreference === 'Flexible') {
      const potentialSaving = Math.round(intercityTransport * 0.35);
      suggestions.push({
        type: 'transport',
        title: 'Use Express Train or Volvo Bus',
        saving: potentialSaving,
        description: `Opting for public transit reduces transport spend by roughly ₹${potentialSaving.toLocaleString('en-IN')}.`,
      });
    }

    if (travelStyle !== 'Budget') {
      const hotelSaving = Math.round(accommodation * (travelStyle === 'Luxury' ? 0.7 : 0.55));
      suggestions.push({
        type: 'accommodation',
        title: travelStyle === 'Luxury' ? 'Move to a curated boutique hotel' : 'Switch to top-rated hostel or homestay',
        saving: hotelSaving,
        description: `Saves approximately ₹${hotelSaving.toLocaleString('en-IN')} across ${nights} night(s) for ${roomsNeeded} room(s).`,
      });
    }

    if (activities > userBudget * 0.15) {
      const actSaving = Math.round(activities * 0.4);
      suggestions.push({
        type: 'activities',
        title: 'Swap high-ticket tours for free heritage walks',
        saving: actSaving,
        description: `Trimming paid excursions and substituting sunrise viewpoints saves ~₹${actSaving.toLocaleString('en-IN')}.`,
      });
    }

    if (food > userBudget * 0.18) {
      const foodSaving = Math.round(food * 0.35);
      suggestions.push({
        type: 'food',
        title: 'Mix local iconic eateries with sit-down cafés',
        saving: foodSaving,
        description: `Enjoying regional street classics for lunch can save ~₹${foodSaving.toLocaleString('en-IN')}.`,
      });
    }

    if (suggestions.length === 0) {
      suggestions.push({
        type: 'duration',
        title: `Shorten trip by 1 day (${Math.max(1, safeDays - 1)} days)`,
        saving: Math.round(excess),
        description: 'Compressing the itinerary removes one night of lodging, meals, and local transit.',
      });
    }
  }

  return {
    transportation,
    accommodation,
    food,
    activities,
    miscellaneous,
    emergencyReserve,
    total,
    remaining,
    utilizationPercent,
    overBudget,
    excessAmount: overBudget ? total - userBudget : 0,
    expensiveCategories,
    suggestions,
    isEstimate: true,
    note: 'Demo estimate in INR — confirm live fares before booking.',
  };
}

export function recalcDayCost(dayPlan) {
  const sum = (dayPlan.activities || []).reduce(
    (acc, item) => acc + Math.max(0, Number(item.estimatedCost) || 0),
    0
  );
  return { ...dayPlan, dayEstimatedCost: Math.round(sum) };
}
