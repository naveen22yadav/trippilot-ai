import mongoose from 'mongoose';

const packingItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    category: { type: String, required: true },
    reason: { type: String, default: '' },
    essential: { type: Boolean, default: false },
    checked: { type: Boolean, default: false },
  },
  { _id: false }
);

const packingListSchema = new mongoose.Schema(
  {
    tripId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    items: { type: [packingItemSchema], default: [] },
    completionPercent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PackingList = mongoose.model('PackingList', packingListSchema);
