import app, { ensureInitialized } from './app.js';
import { env, getCapabilities } from './config/env.js';

async function bootstrap() {
  await ensureInitialized();
  app.listen(env.port, () => {
    const caps = getCapabilities();
    console.log(`\n🚀 TripPilot AI Server running on http://localhost:${env.port}`);
    console.log(`   Database : ${caps.database}`);
    console.log(`   AI Agent : ${caps.ai}`);
    console.log(`   Weather  : ${caps.weather}`);
    console.log(`   CORS     : ${env.allowedOrigins.join(', ')}`);
    console.log(`   Demo Mode: ${caps.demoMode ? 'ENABLED (safe estimates labelled)' : 'OFF (all live)'}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start TripPilot AI server:', err);
  process.exit(1);
});
