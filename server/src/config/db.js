import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the configured connection string and database name.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  const dbName = process.env.MONGODB_DB || 'watcher';
  await mongoose.connect(uri, { dbName });
  console.log(`Connected to MongoDB (db: ${dbName})`);
}
