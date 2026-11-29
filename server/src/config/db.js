import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connects Mongoose to MongoDB using MONGO_URI.
 */
export async function connectDB() {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
}

