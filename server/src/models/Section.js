import mongoose from 'mongoose';

const sectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 60,
    },
  },
  { timestamps: true }
);

sectionSchema.index({ userId: 1, name: 1 });

export const Section = mongoose.model('Section', sectionSchema);
