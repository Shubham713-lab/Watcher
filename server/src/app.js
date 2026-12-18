import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import itemRoutes from './routes/items.js';
import sectionRoutes from './routes/sections.js';

/**
 * Build the Express application so it can run both standalone and inside Netlify Functions.
 */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const apiRouter = express.Router();

  apiRouter.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Ensure MongoDB is connected before any database-backed route runs.
  apiRouter.use(async (_req, _res, next) => {
    try {
      await connectDB();
      return next();
    } catch (err) {
      return next(err);
    }
  });

  apiRouter.use('/auth', authRoutes);
  apiRouter.use('/items', itemRoutes);
  apiRouter.use('/sections', sectionRoutes);

  app.use('/api', apiRouter);
  app.use('/.netlify/functions/api', apiRouter);

  app.use((err, _req, res, _next) => {
    console.error(err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    if (err.name === 'MongooseServerSelectionError') {
      return res.status(503).json({
        error: 'Database unreachable. Ensure MongoDB Atlas Network Access allows 0.0.0.0/0.',
      });
    }
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
