import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Centralized environment configuration so the rest of the app
 * reads validated settings from one place instead of process.env directly.
 */
const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tripsplit',
  jwtSecret: process.env.JWT_SECRET || 'tripsplit_fallback_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};

export default env;
