import dotenv from 'dotenv';
dotenv.config();

const rawPort = Number(process.env.PORT);

export const env = {
  port: Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'trippilot-demo-dev-secret-change-in-production-2026',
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
