const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return 2.5;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(1));
}

export function estimateTravelMinutes(distanceKm, mode = 'Auto / Cab') {
  const m = String(mode).toLowerCase();
  const avgSpeedKmh = m.includes('walk')
    ? 4.5
    : m.includes('cycle')
      ? 12
      : m.includes('train')
        ? 45
        : m.includes('boat')
          ? 18
          : 26;
  return Math.max(8, Math.round((distanceKm / avgSpeedKmh) * 60));
}
