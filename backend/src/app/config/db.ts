import mongoose from 'mongoose';
import { envVars } from './env';

let connectionPromise: Promise<typeof mongoose> | null = null;

export const connectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!envVars.mongo_uri) {
    throw new Error('MONGO_URI environment variable is required');
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(envVars.mongo_uri);
  }

  try {
    await connectionPromise;
  } catch (error) {
    connectionPromise = null;
    throw error;
  }
};
