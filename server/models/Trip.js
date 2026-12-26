import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    slot: { type: String, enum: ['Morning', 'Afternoon', 'Evening'], required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    category: { type: String, default: 'Sightseeing' },
    durationHours: { type: Number, default: 2 },
    estimatedCost: { type: Number, default: 0 },
    transport: { type: String, default: 'Auto / Cab' },
    mealSuggestion: { type: String, default: '' },
    isIndoor: { type: Boolean, default: false },
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const dayPlanSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true },
    date: { type: String, required: true },
    theme: { type: String, default: '' },
    weatherSummary: {
      condition: String,
      tempC: Number,
      rainChance: Number,
      alert: String,
      source: String,
    },
    activities: { type: [activitySchema], default: [] },
    dayEstimatedCost: { type: Number, default: 0 },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    origin: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    destinationSlug: { type: String, default: '' },
    country: { type: String, default: 'India' },
    heroImage: { type: String, default: '' },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    durationDays: { type: Number, required: true, min: 1, max: 30 },
    travellers: { type: Number, required: true, min: 1, max: 20 },
    budget: { type: Number, required: true, min: 1000 },
    currency: { type: String, default: 'INR' },
    travelStyle: { type: String, enum: ['Budget', 'Moderate', 'Luxury'], default: 'Moderate' },
    interests: { type: [String], default: [] },
    transportPreference: {
      type: String,
      enum: ['Train', 'Bus', 'Flight', 'Car', 'Flexible'],
      default: 'Flexible',
    },
    accommodationPreference: { type: String, default: 'Boutique Hotel' },
    hotel: {
      name: String,
      tier: String,
      pricePerNight: Number,
      lat: Number,
      lng: Number,
      area: String,
    },
    coordinates: {
      lat: Number,
      lng: Number,
    },
    itinerary: { type: [dayPlanSchema], default: [] },
    expenses: {
      transportation: { type: Number, default: 0 },
      accommodation: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      activities: { type: Number, default: 0 },
      miscellaneous: { type: Number, default: 0 },
      emergencyReserve: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      remaining: { type: Number, default: 0 },
      utilizationPercent: { type: Number, default: 0 },
      overBudget: { type: Boolean, default: false },
      expensiveCategories: { type: [String], default: [] },
      suggestions: { type: [mongoose.Schema.Types.Mixed], default: [] },
      isEstimate: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: ['Planned', 'Upcoming', 'Completed', 'Draft'],
      default: 'Upcoming',
    },
    dataSource: { type: String, default: 'demo-estimate' },
  },
  { timestamps: true }
);

export const Trip = mongoose.model('Trip', tripSchema);
