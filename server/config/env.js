import dotenv from 'dotenv';
dotenv.config();

const rawPort = Number(process.env.PORT);
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://trippilot-ai-pearl.vercel.app',
  'https://naveen22yadav.github.io',
];

function parseAllowedOrigins() {
  const extra = [
    ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ]
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return [...new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra])];
}

const isProd = (process.env.NODE_ENV || 'development') === 'production';
const configuredJwtSecret = (process.env.JWT_SECRET || '').trim();

if (isProd && !configuredJwtSecret) {
  console.warn(
    '[Security] JWT_SECRET is not set in production environment! Set a strong random JWT_SECRET before handling real user accounts.'
  );
}

export const env = {
  port: Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim().replace(/\/+$/, ''),
  allowedOrigins: parseAllowedOrigins(),
  jwtSecret: configuredJwtSecret || 'trippilot-demo-dev-secret-change-in-production-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  aiProvider: (process.env.AI_PROVIDER || 'gemini').toLowerCase().trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim(),
  openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiBaseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim(),
  openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  weatherApiKey: (process.env.WEATHER_API_KEY || '').trim(),
  mapboxToken: (process.env.MAPBOX_TOKEN || '').trim(),
};

export function getCapabilities() {
  const aiLive =
    (env.aiProvider === 'gemini' && Boolean(env.geminiApiKey)) ||
    (env.aiProvider === 'openai' && Boolean(env.openaiApiKey));

  return {
    database: env.mongodbUri ? 'mongodb' : 'demo-local-json',
    ai: aiLive ? env.aiProvider : 'demo-rule-agent',
    aiLive,
    weather: env.weatherApiKey ? 'openweathermap' : 'demo-seasonal',
    weatherLive: Boolean(env.weatherApiKey),
    maps: env.mapboxToken ? 'mapbox' : 'leaflet-osm',
    demoMode: !env.mongodbUri || !aiLive || !env.weatherApiKey,
  };
}
