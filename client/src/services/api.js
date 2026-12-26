export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

const TOKEN_KEY = 'trippilot_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage quota errors
  }
}

function buildNetworkError() {
  if (import.meta.env.DEV) {
    return 'Unable to reach TripPilot AI server. Please make sure the backend is running on port 5000.';
  }
  return 'Unable to reach the TripPilot AI API. Verify the deployed backend URL is configured in VITE_API_BASE_URL and allows this domain via CORS.';
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error(buildNetworkError());
    err.status = 0;
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      import.meta.env.DEV
        ? 'API returned a non-JSON response. Confirm the Express backend is running on port 5000.'
        : 'Backend API is not connected to this deployment (received HTML instead of JSON). Set VITE_API_BASE_URL to your deployed Express backend URL.'
    );
    err.status = res.status || 502;
    throw err;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data?.details || null;
    throw err;
  }
  return data;
}

export const api = {
  health: () => apiRequest('/health', { auth: false }),

  // Auth
  signup: (payload) => apiRequest('/auth/signup', { method: 'POST', body: payload, auth: false }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload, auth: false }),
  demoLogin: () => apiRequest('/auth/demo', { method: 'POST', auth: false }),
  getProfile: () => apiRequest('/auth/profile'),
  updateProfile: (payload) => apiRequest('/auth/profile', { method: 'PUT', body: payload }),

  // Catalog & Trips
  catalogDestinations: () => apiRequest('/trips/catalog/destinations', { auth: false }),
  listTrips: () => apiRequest('/trips'),
  getTrip: (id) => apiRequest(`/trips/${id}`),
  createTrip: (payload) => apiRequest('/trips', { method: 'POST', body: payload }),
  updateTrip: (id, payload) => apiRequest(`/trips/${id}`, { method: 'PUT', body: payload }),
  deleteTrip: (id) => apiRequest(`/trips/${id}`, { method: 'DELETE' }),
  regenerateItinerary: (id, day = null) =>
    apiRequest(`/trips/${id}/regenerate`, { method: 'POST', body: day ? { day } : {} }),
  calculateBudget: (payload) =>
    apiRequest('/trips/budget/calculate', { method: 'POST', body: payload, auth: false }),

  // AI & Smart Plan Adjustment
  recommend: (payload) => apiRequest('/ai/recommend', { method: 'POST', body: payload, auth: false }),
  getConversation: (tripId) => apiRequest(`/ai/chat/${tripId}`),
  sendChat: (tripId, message) => apiRequest(`/ai/chat/${tripId}`, { method: 'POST', body: { message } }),
  generateProposal: (tripId, payload) =>
    apiRequest(`/ai/adjust/${tripId}`, { method: 'POST', body: payload }),
  applyProposal: (tripId, proposedPatch) =>
    apiRequest(`/ai/apply/${tripId}`, { method: 'POST', body: { proposedPatch } }),

  // Packing List
  getPacking: (tripId) => apiRequest(`/packing/${tripId}`),
  regeneratePacking: (tripId) => apiRequest(`/packing/${tripId}/regenerate`, { method: 'POST' }),
  updatePacking: (tripId, items) => apiRequest(`/packing/${tripId}`, { method: 'PUT', body: { items } }),
};
