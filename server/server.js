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

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Health & capabilities endpoint (never exposes secrets!)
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

async function bootstrap() {
  const mongoReady = await connectDB();
  if (!mongoReady) {
    await initDemoStore();
  }
  app.listen(env.port, () => {
    const caps = getCapabilities();
    console.log(`\n🚀 TripPilot AI Server running on http://localhost:${env.port}`);
    console.log(`   Database : ${caps.database}`);
    console.log(`   AI Agent : ${caps.ai}`);
    console.log(`   Weather  : ${caps.weather}`);
    console.log(`   Demo Mode: ${caps.demoMode ? 'ENABLED (safe estimates labelled)' : 'OFF (all live)'}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start TripPilot AI server:', err);
  process.exit(1);
});
