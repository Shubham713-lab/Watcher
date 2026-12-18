import { Router } from 'express';
import mongoose from 'mongoose';
import { MEDIA_TYPES, WATCH_STATUSES, WatchItem } from '../models/WatchItem.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extract and normalize allowed WatchItem fields from a request body.
 */
function sanitizeItemPayload(body, isUpdate = false) {
  const payload = {};

  if (!isUpdate || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return { error: 'Title is required' };
    }
    payload.title = title;
  }

  if (!isUpdate || body.type !== undefined) {
    const type = body.type ?? 'movie';
    if (!MEDIA_TYPES.includes(type)) {
      return { error: 'Type must be movie or series' };
    }
    payload.type = type;
  }

  if (!isUpdate || body.status !== undefined) {
    const status = body.status ?? 'watching';
    if (!WATCH_STATUSES.includes(status)) {
      return { error: 'Invalid watch status' };
    }
    payload.status = status;
  }

  if (body.currentSeason !== undefined) {
    const season = Number(body.currentSeason);
    if (!Number.isInteger(season) || season < 1) {
      return { error: 'Current season must be a whole number >= 1' };
    }
    payload.currentSeason = season;
  }

  if (body.currentEpisode !== undefined) {
    const episode = Number(body.currentEpisode);
    if (!Number.isInteger(episode) || episode < 0) {
      return { error: 'Current episode must be a whole number >= 0' };
    }
    payload.currentEpisode = episode;
  }

  if (body.rating !== undefined) {
    if (body.rating === null || body.rating === '') {
      payload.rating = null;
    } else {
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return { error: 'Rating must be between 1 and 5' };
      }
      payload.rating = rating;
    }
  }

  if (body.genre !== undefined) {
    payload.genre = typeof body.genre === 'string' ? body.genre.trim() : '';
  }

  if (body.notes !== undefined) {
    payload.notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  }

  return { payload };
}

router.get('/', async (req, res, next) => {
  try {
    const filter = { userId: req.userId };

    if (req.query.status && WATCH_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.type && MEDIA_TYPES.includes(req.query.type)) {
      filter.type = req.query.type;
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const regex = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      filter.$or = [{ title: regex }, { genre: regex }, { notes: regex }];
    }

    const items = await WatchItem.find(filter).sort({ updatedAt: -1 });
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { payload, error } = sanitizeItemPayload(req.body || {}, false);
    if (error) {
      return res.status(400).json({ error });
    }

    const item = await WatchItem.create({
      ...payload,
      userId: req.userId,
    });
    return res.status(201).json({ item });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid item ID' });
    }

    const { payload, error } = sanitizeItemPayload(req.body || {}, true);
    if (error) {
      return res.status(400).json({ error });
    }

    const item = await WatchItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: payload },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    return res.json({ item });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid item ID' });
    }

    const deleted = await WatchItem.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Item not found' });
    }

    return res.json({ deletedId: req.params.id });
  } catch (err) {
    return next(err);
  }
});

export default router;
