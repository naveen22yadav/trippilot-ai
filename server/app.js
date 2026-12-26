import express from 'express';
import cors from 'cors';
import { env, getCapabilities } from './config/env.js';
import { connectDB } from './config/db.js';
import { initDemoStore } from './utils/inMemoryStore.js';
import authRoutes from './routes/authRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import packingRoutes from './routes/packingRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

let initPromise = null;
export function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      const mongoReady = await connectDB();
      if (!mongoReady) {
        await initDemoStore();
      }
      return mongoReady;
    })();
  }
  return initPromise;
}

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Explicit CORS allowlist (allows configured frontend origins + same-origin / CLI requests)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (env.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      // Allow local LAN testing in non-production development only
      if (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(normalized)) {
        return callback(null, true);
      }
      const corsErr = new Error(`Origin ${origin} is not permitted by CORS policy.`);
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '2mb' }));

// Ensure DB or Demo Store is initialized before handling API requests (serverless-safe)
app.use(async (_req, _res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

// Friendly root response for backend deployments
app.get('/', (_req, res) => {
  res.json({
    service: 'TripPilot AI API',
    status: 'ok',
    health: '/api/health',
    capabilities: getCapabilities(),
  });
});

// Health & capabilities endpoint (never exposes secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TripPilot AI API',
    timestamp: new Date().toISOString(),
    capabilities: getCapabilities(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/packing', packingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
