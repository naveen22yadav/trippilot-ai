import { env } from '../config/env.js';
import { findDestination } from '../data/destinations.js';

export async function getWeatherForecast(destination, durationDays = 4) {
  const dest = findDestination(destination);
  const days = Math.max(1, Math.min(14, Number(durationDays) || 4));

  if (env.weatherApiKey) {
    try {
      const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(destination)}&units=metric&appid=${env.weatherApiKey}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json();
        const list = data.list || [];
        const forecasts = [];
        for (let i = 0; i < days; i++) {
          const sample = list[Math.min(i * 8, list.length - 1)];
          if (sample) {
            const rainChance = Math.round((sample.pop || 0) * 100);
            const condition = sample.weather?.[0]?.description || 'Clear';
            forecasts.push({
              condition: condition.replace(/\b\w/g, (c) => c.toUpperCase()),
              tempC: Math.round(sample.main?.temp ?? 24),
              rainChance,
              alert: rainChance >= 60 ? 'Rain likely — consider indoor swaps.' : null,
              source: 'openweathermap-live',
            });
          }
        }
        if (forecasts.length > 0) return forecasts;
      }
    } catch (err) {
      console.warn('[Weather] Live API failed, falling back to demo seasonal forecast:', err.message);
    }
  }

  // Clearly labelled seasonal demo forecast fallback
  const baseTemp = dest?.weatherProfile?.tempC ?? 25;
  const baseRain = dest?.weatherProfile?.rainChance ?? 20;
  const baseCond = dest?.weatherProfile?.condition ?? 'Pleasant & Partly Sunny';

  return Array.from({ length: days }, (_, idx) => {
    const variation = (idx % 3) - 1;
    const rainChance = Math.min(85, Math.max(5, baseRain + (idx === 1 ? 28 : variation * 12)));
    const isRainy = rainChance >= 60;
    return {
      condition: isRainy ? 'Scattered Showers Expected' : baseCond,
      tempC: Math.round(baseTemp + variation * 2),
      rainChance,
      alert: isRainy ? 'Demo forecast indicates possible rain — indoor alternatives recommended.' : null,
      source: 'demo-seasonal',
    };
  });
}
