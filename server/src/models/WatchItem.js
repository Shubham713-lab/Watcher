import mongoose from 'mongoose';

export const MEDIA_TYPES = ['movie', 'series', 'anime'];
export const WATCH_STATUSES = ['watching', 'watched', 'plan_to_watch'];

const seasonCountSchema = new mongoose.Schema(
  {
    season: {
      type: Number,
      required: true,
      min: 1,
    },
    episodes: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const watchItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    type: {
      type: String,
      enum: MEDIA_TYPES,
      required: true,
      default: 'movie',
    },
    status: {
      type: String,
      enum: WATCH_STATUSES,
      required: true,
      default: 'watching',
    },
    currentSeason: {
      type: Number,
      min: 1,
      default: 1,
    },
    currentEpisode: {
      type: Number,
      min: 0,
      default: 1,
    },
    seasons: {
      type: [seasonCountSchema],
      default: [],
    },
    partNumber: {
      type: Number,
      min: 1,
      default: null,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    genre: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { timestamps: true }
);

watchItemSchema.index({ userId: 1, updatedAt: -1 });

export const WatchItem = mongoose.model('WatchItem', watchItemSchema);
