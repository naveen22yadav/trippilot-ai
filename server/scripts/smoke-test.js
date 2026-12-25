const BASE = process.env.API_URL || 'http://localhost:5000/api';

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  console.log('Running TripPilot AI API smoke tests against', BASE);

  const health = await req('/health');
  assert(health.status === 200 && health.data.status === 'ok', 'Health check should return ok');
  console.log('✓ /health', health.data.capabilities);

  const catalog = await req('/trips/catalog/destinations');
  assert(catalog.status === 200 && catalog.data.destinations.length >= 6, 'Catalog should return destinations');
  console.log(`✓ /trips/catalog/destinations (${catalog.data.destinations.length} destinations)`);

  const rec = await req('/ai/recommend', {
    method: 'POST',
    body: JSON.stringify({ origin: 'Bengaluru', budget: 30000, days: 4, activities: ['History', 'Food'], season: 'Winter' }),
  });
  assert(rec.status === 200 && rec.data.recommendations.length > 0, 'Recommend should return matches');
  console.log('✓ /ai/recommend top pick:', rec.data.recommendations[0].name);

  const demoAuth = await req('/auth/demo', { method: 'POST' });
  assert(demoAuth.status === 200 && demoAuth.data.token, 'Demo login should return JWT');
  const authHeader = { Authorization: `Bearer ${demoAuth.data.token}` };
  console.log('✓ /auth/demo authenticated as', demoAuth.data.user.email);

  const trips = await req('/trips', { headers: authHeader });
  assert(trips.status === 200 && trips.data.trips.length >= 2, 'Demo account should have seeded trips');
  const firstTripId = trips.data.trips[0].id;
  console.log(`✓ /trips (${trips.data.trips.length} trips loaded)`);

  const detail = await req(`/trips/${firstTripId}`, { headers: authHeader });
  assert(detail.status === 200 && detail.data.trip.mapData?.points?.length > 0, 'Trip detail should include map points');
  console.log(`✓ /trips/:id (${detail.data.trip.mapData.points.length} map pins)`);

  const weatherProp = await req(`/ai/adjust/${firstTripId}`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ mode: 'weather', day: 2 }),
  });
  assert(weatherProp.status === 200 && weatherProp.data.proposal?.proposedPatch, 'Weather adjustment proposal should succeed');
  console.log('✓ /ai/adjust (weather):', weatherProp.data.proposal.title);

  const rescueProp = await req(`/ai/adjust/${firstTripId}`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ mode: 'budget-rescue' }),
  });
  assert(rescueProp.status === 200 && rescueProp.data.proposal?.proposedTotal <= rescueProp.data.proposal?.currentTotal, 'Budget rescue should reduce or match cost');
  console.log('✓ /ai/adjust (budget-rescue): savings ₹' + (rescueProp.data.proposal.currentTotal - rescueProp.data.proposal.proposedTotal));

  const chat = await req(`/ai/chat/${firstTripId}`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ message: 'What if it rains tomorrow?' }),
  });
  assert(chat.status === 200 && chat.data.assistantMessage?.proposal, 'Chat should trigger weather proposal tool');
  console.log('✓ /ai/chat tool execution verified');

  const pack = await req(`/packing/${firstTripId}`, { headers: authHeader });
  assert(pack.status === 200 && pack.data.packingList?.items?.length > 5, 'Packing list should have items');
  console.log(`✓ /packing/:tripId (${pack.data.packingList.items.length} items)`);

  // Create & clean up a test trip
  const created = await req('/trips', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      origin: 'Delhi',
      destination: 'Udaipur',
      startDate: '2027-01-10',
      endDate: '2027-01-12',
      travellers: 2,
      budget: 28000,
      travelStyle: 'Moderate',
      interests: ['History', 'Nature'],
      transportPreference: 'Train',
    }),
  });
  assert(created.status === 201 && created.data.trip?.durationDays === 3, 'Created trip should be 3 days');
  const createdId = created.data.trip.id;
  console.log('✓ POST /trips created:', created.data.trip.title);

  const deleted = await req(`/trips/${createdId}`, { method: 'DELETE', headers: authHeader });
  assert(deleted.status === 200 && deleted.data.success, 'Delete trip should succeed');
  console.log('✓ DELETE /trips/:id cleaned up test trip');

  console.log('\n✅ All TripPilot AI backend smoke tests passed!');
}

run().catch((err) => {
  console.error('\n❌ Smoke test failed:', err.message);
  process.exit(1);
});
