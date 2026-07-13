import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.includes('YOUR_MONGODB_CONNECTION_STRING') || mongoUri.includes('<')) {
    console.warn('MONGODB_URI is not configured. Starting without a live MongoDB connection.');
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      autoIndex: true,
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
  }
}
