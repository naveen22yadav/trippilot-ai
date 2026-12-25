import { usingMongo } from '../config/db.js';
import { User } from '../models/User.js';
import { Trip } from '../models/Trip.js';
import { Conversation } from '../models/Conversation.js';
import { PackingList } from '../models/PackingList.js';
import { demoStore } from '../utils/inMemoryStore.js';

function normalizeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id && !obj.id) {
    obj.id = obj._id.toString();
  }
  delete obj._id;
  delete obj.__v;
  return obj;
}

export const storage = {
  // Users
  async findUserByEmail(email) {
    if (usingMongo()) {
      const u = await User.findOne({ email: String(email).toLowerCase() });
      return normalizeDoc(u);
    }
    return demoStore.findUserByEmail(email);
  },

  async findUserById(id) {
    if (usingMongo()) {
      try {
        const u = await User.findById(id);
        return normalizeDoc(u);
      } catch {
        return null;
      }
    }
    return demoStore.findUserById(id);
  },

  async createUser(data) {
    if (usingMongo()) {
      const u = await User.create(data);
      return normalizeDoc(u);
    }
    return demoStore.createUser(data);
  },

  async updateUser(id, patch) {
    if (usingMongo()) {
      const u = await User.findByIdAndUpdate(id, patch, { new: true });
      return normalizeDoc(u);
    }
    return demoStore.updateUser(id, patch);
  },

  // Trips
  async getTripsByUser(userId) {
    if (usingMongo()) {
      const trips = await Trip.find({ userId }).sort({ updatedAt: -1 });
      return trips.map(normalizeDoc);
    }
    return demoStore.getTripsByUser(userId);
  },

  async findTripById(id) {
    if (usingMongo()) {
      try {
        const t = await Trip.findById(id);
        return normalizeDoc(t);
      } catch {
        return null;
      }
    }
    return demoStore.findTripById(id);
  },

  async createTrip(data) {
    if (usingMongo()) {
      const t = await Trip.create(data);
      return normalizeDoc(t);
    }
    return demoStore.createTrip(data);
  },

  async updateTrip(id, patch) {
    if (usingMongo()) {
      const t = await Trip.findByIdAndUpdate(id, patch, { new: true });
      return normalizeDoc(t);
    }
    return demoStore.updateTrip(id, patch);
  },

  async deleteTrip(id) {
    if (usingMongo()) {
      const deleted = await Trip.findByIdAndDelete(id);
      if (deleted) {
        await Conversation.deleteMany({ tripId: id });
        await PackingList.deleteMany({ tripId: id });
        return true;
      }
      return false;
    }
    return demoStore.deleteTrip(id);
  },

  // Conversations
  async findConversation(userId, tripId) {
    if (usingMongo()) {
      const c = await Conversation.findOne({ userId, tripId });
      return normalizeDoc(c);
    }
    return demoStore.findConversation(userId, tripId);
  },

  async upsertConversation(userId, tripId, messages) {
    if (usingMongo()) {
      const c = await Conversation.findOneAndUpdate(
        { userId, tripId },
        { userId, tripId, messages },
        { upsert: true, new: true }
      );
      return normalizeDoc(c);
    }
    return demoStore.upsertConversation(userId, tripId, messages);
  },

  // Packing lists
  async findPackingList(tripId) {
    if (usingMongo()) {
      const p = await PackingList.findOne({ tripId });
      return normalizeDoc(p);
    }
    return demoStore.findPackingList(tripId);
  },

  async upsertPackingList(userId, tripId, items) {
    const total = items.length || 1;
    const checked = items.filter((i) => i.checked).length;
    const completionPercent = Math.round((checked / total) * 100);
    if (usingMongo()) {
      const p = await PackingList.findOneAndUpdate(
        { tripId },
        { tripId, userId, items, completionPercent },
        { upsert: true, new: true }
      );
      return normalizeDoc(p);
    }
    return demoStore.upsertPackingList(userId, tripId, items);
  },
};

export function toSafeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}
