import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    timestamp: { type: String, default: () => new Date().toISOString() },
    source: { type: String, default: 'demo-rule-agent' },
    actions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    proposal: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    tripId: { type: String, required: true, index: true },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, tripId: 1 }, { unique: true });

export const Conversation = mongoose.model('Conversation', conversationSchema);
