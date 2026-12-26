import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Compass,
  Loader2,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ACCOMMODATION_OPTIONS,
  addDaysISO,
  calcDaysInclusive,
  formatINR,
  INTEREST_OPTIONS,
  TRANSPORT_OPTIONS,
  TRAVEL_STYLES,
} from '../utils/format';

export function CreateTripPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, loginDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const defaultStart = addDaysISO('', 7);
  const defaultDays = Math.max(1, Number(searchParams.get('days')) || 4);

  const [form, setForm] = useState({
    title: '',
    origin: searchParams.get('origin') || user?.homeCity || 'Bengaluru',
    destination: searchParams.get('destination') || 'Jaipur',
    startDate: defaultStart,
    endDate: addDaysISO(defaultStart, defaultDays - 1),
    travellers: 2,
    budget: Number(searchParams.get('budget')) || 35000,
    travelStyle: searchParams.get('style') || 'Moderate',
    interests: ['History', 'Food', 'Nature'],
    transportPreference: 'Train',
    accommodationPreference: ACCOMMODATION_OPTIONS[0],
  });

  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const durationDays = useMemo(
    () => calcDaysInclusive(form.startDate, form.endDate),
    [form.startDate, form.endDate]
  );

  // Live INR estimate preview while user fills the form
  useEffect(() => {
    if (durationDays < 1 || !form.destination || Number(form.budget) < 1000) {
      setPreview(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .calculateBudget({
          budget: Number(form.budget),
          travellers: Number(form.travellers),
          durationDays,
          travelStyle: form.travelStyle,
          transportPreference: form.transportPreference,
          destination: form.destination,
          origin: form.origin,
        })
        .then((res) => setPreview(res.expenses))
        .catch(() => {});
    }, 280);
    return () => clearTimeout(timer);
  }, [
    form.budget,
    form.travellers,
    form.travelStyle,
    form.transportPreference,
    form.destination,
    form.origin,
    durationDays,
  ]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleInterest = (tag) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter((i) => i !== tag)
        : [...prev.interests, tag],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (durationDays < 1) {
      setError('Return date must be on or after the departure date.');
      return;
    }
    if (durationDays > 30) {
      setError('Trips are currently supported up to 30 days.');
      return;
    }
    if (form.interests.length === 0) {
      setError('Please select at least one travel interest.');
      return;
    }

    setSubmitting(true);
    try {
      // Allow frictionless hackathon testing: sign into demo account if user hasn't signed in yet
      if (!isAuthenticated) {
        await loginDemo();
        showToast('Started Demo Account session so your trip is saved persistently.', 'info');
      }
      const res = await api.createTrip({
        ...form,
        travellers: Number(form.travellers),
        budget: Number(form.budget),
      });
      showToast(`Generated your ${res.trip.durationDays}-day ${res.trip.destination} itinerary!`, 'success');
      navigate(`/trips/${res.trip.id}`);
    } catch (err) {
      setError(err.message || 'Could not generate trip. Please verify your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tealbrand-600">
            Trip Builder
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-navy-900 mt-1">
            Plan Your Next Trip
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1">
            Configure your constraints — TripPilot AI builds your itinerary, budget, map, and
            packing checklist automatically.
          </p>
        </div>
        <Link
          to="/recommend"
          className="inline-flex items-center gap-2 text-sm font-semibold text-tealbrand-700 hover:text-tealbrand-800 bg-tealbrand-50 px-4 py-2 rounded-xl border border-tealbrand-200 self-start sm:self-auto"
        >
          <Compass className="h-4 w-4" />
          Don&apos;t know where to go?
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white rounded-3xl border border-sand-200 shadow-card p-6 sm:p-8 space-y-6"
        >
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 text-sm p-3.5 rounded-xl"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trip-origin" className="block text-sm font-medium text-navy-900 mb-1.5">
                Starting City *
              </label>
              <input
                id="trip-origin"
                type="text"
                required
                value={form.origin}
                onChange={(e) => setField('origin', e.target.value)}
                placeholder="e.g. Bengaluru"
                className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
              />
            </div>

            <div>
              <label htmlFor="trip-dest" className="block text-sm font-medium text-navy-900 mb-1.5">
                Destination or Region *
              </label>
              <input
                id="trip-dest"
                type="text"
                required
                list="popular-destinations-list"
                value={form.destination}
                onChange={(e) => setField('destination', e.target.value)}
                placeholder="e.g. Jaipur, Goa, Manali..."
                className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
              />
              <datalist id="popular-destinations-list">
                <option value="Jaipur" />
                <option value="Goa" />
                <option value="Manali" />
                <option value="Munnar" />
                <option value="Udaipur" />
                <option value="Varanasi" />
                <option value="Rishikesh" />
                <option value="Pondicherry" />
                <option value="Darjeeling" />
                <option value="Bali" />
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="trip-title" className="block text-sm font-medium text-navy-900 mb-1.5">
              Trip Name <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="trip-title"
              type="text"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder={`e.g. Winter Break in ${form.destination || 'Goa'}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="trip-start" className="block text-sm font-medium text-navy-900 mb-1.5">
                Departure Date *
              </label>
              <input
                id="trip-start"
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setField('startDate', e.target.value)}
                className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
              />
            </div>

            <div>
              <label htmlFor="trip-end" className="block text-sm font-medium text-navy-900 mb-1.5">
                Return Date *
              </label>
              <input
                id="trip-end"
                type="date"
                required
                min={form.startDate}
                value={form.endDate}
                onChange={(e) => setField('endDate', e.target.value)}
                className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-navy-900 mb-1.5">Trip Duration</span>
              <div className="h-[42px] px-3.5 rounded-xl bg-tealbrand-50 border border-tealbrand-200 flex items-center gap-2 text-sm font-bold text-tealbrand-800">
                <Calendar className="h-4 w-4" />
                {durationDays > 0 ? `${durationDays} day${durationDays > 1 ? 's' : ''}` : 'Invalid dates'}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trip-travellers" className="block text-sm font-medium text-navy-900 mb-1.5">
                Number of Travellers *
              </label>
              <div className="relative">
                <Users className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="trip-travellers"
                  type="number"
                  required
                  min={1}
                  max={20}
                  value={form.travellers}
                  onChange={(e) => setField('travellers', e.target.value)}
                  className="field-input w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
                />
              </div>
            </div>

            <div>
              <label htmlFor="trip-budget" className="block text-sm font-medium text-navy-900 mb-1.5">
                Total Budget (INR) *
              </label>
              <div className="relative">
                <Wallet className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="trip-budget"
                  type="number"
                  required
                  min={1000}
                  step={500}
                  value={form.budget}
                  onChange={(e) => setField('budget', e.target.value)}
                  className="field-input w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
                />
              </div>
            </div>
          </div>

          {/* Travel Style */}
          <div>
            <span className="block text-sm font-medium text-navy-900 mb-2">Travel Style</span>
            <div className="grid grid-cols-3 gap-3">
              {TRAVEL_STYLES.map((style) => {
                const active = form.travelStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setField('travelStyle', style)}
                    className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                        : 'bg-sand-50 text-slate-700 border-sand-200 hover:border-navy-300'
                    }`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interests */}
          <div>
            <span className="block text-sm font-medium text-navy-900 mb-2">
              Interests <span className="text-xs text-slate-500 font-normal">(pick at least 1)</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((tag) => {
                const active = form.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleInterest(tag)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                      active
                        ? 'bg-tealbrand-600 text-white border-tealbrand-600'
                        : 'bg-white text-slate-700 border-sand-200 hover:border-tealbrand-500'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trip-transport" className="block text-sm font-medium text-navy-900 mb-1.5">
                Transport Preference
              </label>
              <select
                id="trip-transport"
                value={form.transportPreference}
                onChange={(e) => setField('transportPreference', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
              >
                {TRANSPORT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="trip-stay" className="block text-sm font-medium text-navy-900 mb-1.5">
                Accommodation Preference
              </label>
              <select
                id="trip-stay"
                value={form.accommodationPreference}
                onChange={(e) => setField('accommodationPreference', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
              >
                {ACCOMMODATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {!isAuthenticated && (
              <p className="text-xs text-slate-500">
                Not signed in yet — clicking Generate opens a persistent Demo session automatically.
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="sm:ml-auto inline-flex items-center justify-center gap-2 bg-tealbrand-600 hover:bg-tealbrand-700 disabled:opacity-60 text-white font-semibold px-7 py-3.5 rounded-xl shadow-sm transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  Generating Itinerary...
                </>
              ) : (
                <>
                  <Sparkles className="h-4.5 w-4.5" />
                  Generate My Trip
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live estimate sidebar */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="bg-navy-900 text-white rounded-3xl p-6 shadow-elevated space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-tealbrand-200">
                Live Estimate Preview (Demo)
              </p>
              <h2 className="text-xl font-bold mt-1">
                {form.destination || 'Your Trip'} · {durationDays > 0 ? `${durationDays} Days` : '—'}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {form.origin || 'Origin'} → {form.destination || 'Destination'} · {form.travellers}{' '}
                traveller{Number(form.travellers) > 1 ? 's' : ''}
              </p>
            </div>

            {preview ? (
              <>
                <div className="space-y-2.5 text-sm border-y border-navy-700/80 py-4">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Transport ({form.transportPreference})</span>
                    <span className="font-semibold">{formatINR(preview.transportation)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Accommodation ({form.travelStyle})</span>
                    <span className="font-semibold">{formatINR(preview.accommodation)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Food &amp; Dining</span>
                    <span className="font-semibold">{formatINR(preview.food)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Misc &amp; 8% Reserve</span>
                    <span className="font-semibold">
                      {formatINR(preview.miscellaneous + preview.emergencyReserve)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs uppercase tracking-wide text-slate-400">
                      Est. Total (excl. custom tours)
                    </span>
                    <span className="text-2xl font-display font-extrabold text-tealbrand-200">
                      {formatINR(preview.total)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-navy-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        preview.overBudget ? 'bg-amber-400' : 'bg-tealbrand-500'
                      }`}
                      style={{ width: `${Math.min(100, preview.utilizationPercent)}%` }}
                    />
                  </div>
                  <p
                    className={`text-xs font-medium ${
                      preview.overBudget ? 'text-amber-300' : 'text-tealbrand-200'
                    }`}
                  >
                    {preview.overBudget
                      ? `~${formatINR(preview.excessAmount)} above your budget — Budget Rescue Mode will be ready after generation.`
                      : `${preview.utilizationPercent}% of your ${formatINR(form.budget)} budget`}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-300">
                Enter valid dates and budget to preview estimated INR expenses.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
