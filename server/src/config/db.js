import mongoose from 'mongoose';

let cachedPromise = null;

/**
 * Connect to MongoDB, reusing any existing or in-flight connection across serverless invocations.
 */
export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cachedPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGODB_URI is not set in environment variables');
    }

    const dbName = process.env.MONGODB_DB || 'watcher';
    cachedPromise = mongoose
      .connect(uri, { dbName, serverSelectionTimeoutMS: 5000 })
      .then((conn) => {
        console.log(`Connected to MongoDB (db: ${dbName})`);
        return conn;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }

  await cachedPromise;
  return mongoose.connection;
}
