import { findDestination } from '../data/destinations.js';
import { newId } from './crypto.js';

export function generatePackingChecklist(trip) {
  const dest = findDestination(trip.destination);
  const days = Math.max(1, Number(trip.durationDays) || 3);
  const interests = new Set(trip.interests || []);
  const avgRain =
    trip.itinerary?.length > 0
      ? trip.itinerary.reduce((s, d) => s + (d.weatherSummary?.rainChance || 0), 0) / trip.itinerary.length
      : dest?.weatherProfile?.rainChance || 20;
  const avgTemp =
    trip.itinerary?.length > 0
      ? trip.itinerary.reduce((s, d) => s + (d.weatherSummary?.tempC || 24), 0) / trip.itinerary.length
      : dest?.weatherProfile?.tempC || 24;

  const items = [];
  const push = (label, category, reason, essential = false) => {
    items.push({ id: newId('pack'), label, category, reason, essential, checked: false });
  };

  // Documents & Essentials
  push('Government Photo ID (Aadhaar / Passport)', 'Documents', 'Mandatory for hotel check-in & transit', true);
  push('Digital & printed trip tickets / confirmations', 'Documents', 'Smooth boarding & entry checks', true);
  if (trip.country && trip.country.toLowerCase() !== 'india') {
    push('Valid Visa, travel insurance & forex card', 'Documents', 'Required for international travel', true);
    push('Universal travel power adapter', 'Tech', 'Outlet compatibility abroad', true);
  }
  push('Debit/Credit cards + emergency cash', 'Documents', 'Useful for local markets & autos', true);

  // Clothing based on duration & temp
  push(`${Math.min(days + 1, 8)} sets of breathable daily outfits`, 'Clothing', `Sized for a ${days}-day trip`, true);
  push('Comfortable broken-in walking shoes', 'Footwear', 'Daily sightseeing & fort/market walks', true);
  push('Sleepwear & innerwear', 'Clothing', `${days} nights of travel`, true);

  if (avgTemp <= 17) {
    push('Thermal inner layer & warm fleece jacket', 'Clothing', `Forecast averages ~${Math.round(avgTemp)}°C`, true);
    push('Woollen beanie, scarf & gloves', 'Clothing', 'Chilly mornings & evening viewpoints', false);
  } else if (avgTemp >= 27) {
    push('Light cotton / linen shirts & sunglasses', 'Clothing', `Warm ~${Math.round(avgTemp)}°C daytime weather`, false);
    push('Wide-brim hat or cap', 'Clothing', 'Afternoon sun protection', false);
  }

  if (avgRain >= 40) {
    push('Compact windproof umbrella or rain poncho', 'Weather Gear', `~${Math.round(avgRain)}% rain probability during trip`, true);
    push('Waterproof pouch for phone & wallet', 'Weather Gear', 'Protect electronics during showers', false);
  }

  // Activity-driven items
  if (interests.has('Beaches')) {
    push('Swimwear & quick-dry microfiber towel', 'Activities', 'Beach & water excursions', true);
    push('Reef-safe SPF 50 sunscreen & flip-flops', 'Toiletries', 'Coastal UV protection', false);
  }
  if (interests.has('Adventure')) {
    push('Lightweight daypack (15–20L)', 'Gear', 'Hikes, safaris & outdoor excursions', true);
    push('Grip trekking shoes or sport sandals', 'Footwear', 'Uneven trails & water activities', false);
    push('Electrolyte sachets & mini first-aid kit', 'Health', 'Outdoor stamina & safety', false);
  }
  if (interests.has('Spirituality') || interests.has('History')) {
    push('Modest scarf / shawl for temple visits', 'Clothing', 'Cultural dress etiquette at shrines', false);
    push('Easy slip-on sandals or extra socks', 'Footwear', 'Quick removal at heritage temples', false);
  }
  if (interests.has('Shopping')) {
    push('Foldable tote / extra duffle bag', 'Gear', 'Room for souvenirs & local crafts', false);
  }

  // Destination-specific tips
  for (const hint of dest?.packingHints || []) {
    if (!items.some((i) => i.label.toLowerCase().includes(hint.toLowerCase().slice(0, 10)))) {
      push(hint, 'Destination Tip', `Recommended specifically for ${dest.name}`, false);
    }
  }

  // Tech & Toiletries
  push('Phone charger + 10,000mAh power bank', 'Tech', 'Navigation, maps & tickets all day', true);
  push('Travel-size toiletries & hand sanitizer', 'Toiletries', 'Daily hygiene essentials', true);
  push('Personal medications & motion-sickness tabs', 'Health', 'Safety backup while moving between places', true);
  push('Reusable insulated water bottle', 'Gear', 'Stay hydrated & cut plastic waste', false);

  return items;
}
