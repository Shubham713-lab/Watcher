import { Router } from 'express';
import mongoose from 'mongoose';
import { Section } from '../models/Section.js';
import { WatchItem } from '../models/WatchItem.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req, res, next) => {
  try {
    const sections = await Section.find({ userId: req.userId }).sort({ createdAt: 1 });
    return res.json({ sections });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 60) {
      return res.status(400).json({ error: 'Section name must be between 1 and 60 characters' });
    }

    const existing = await Section.findOne({
      userId: req.userId,
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    });
    if (existing) {
      return res.status(409).json({ error: 'A section with this name already exists' });
    }

    const section = await Section.create({ userId: req.userId, name });
    return res.status(201).json({ section });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid section ID' });
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 60) {
      return res.status(400).json({ error: 'Section name must be between 1 and 60 characters' });
    }

    const duplicate = await Section.findOne({
      _id: { $ne: req.params.id },
      userId: req.userId,
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    });
    if (duplicate) {
      return res.status(409).json({ error: 'Another section already uses this name' });
    }

    const section = await Section.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: { name } },
      { new: true, runValidators: true }
    );

    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    return res.json({ section });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid section ID' });
    }

    const deleted = await Section.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Section not found' });
    }

    // Keep items intact by clearing their custom section reference.
    await WatchItem.updateMany(
      { userId: req.userId, sectionId: req.params.id },
      { $set: { sectionId: null } }
    );

    return res.json({ deletedId: req.params.id });
  } catch (err) {
    return next(err);
  }
});

export default router;
