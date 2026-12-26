import mongoose from 'mongoose';
import { env } from './env.js';

let isMongoConnected = false;

export async function connectDB() {
  if (!env.mongodbUri) {
    console.log('[DB] MONGODB_URI not set — running in Demo Mode with local JSON persistence.');
    isMongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    isMongoConnected = true;
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.host})`);
    return true;
  } catch (err) {
    console.warn(`[DB] MongoDB connection failed (${err.message}). Falling back to Demo Mode local persistence.`);
    isMongoConnected = false;
    return false;
  }
}

export function usingMongo() {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
