import { useState } from 'react';
import {
  Clock,
  CloudRain,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sun,
  Trash2,
  Utensils,
  Wallet,
  Car,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/Modal';
import { formatDateShort, formatINR } from '../../utils/format';

const SLOTS = ['Morning', 'Afternoon', 'Evening'];

export function ItineraryTab({ trip, onTripUpdated }) {
  const { showToast } = useToast();
  const [selectedDay, setSelectedDay] = useState(0); // 0 = All days
  const [regenLoading, setRegenLoading] = useState(null); // null | 'all' | dayNum
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDay, setEditingDay] = useState(1);
  const [editingActivity, setEditingActivity] = useState(null);
  const [draft, setDraft] = useState({
    slot: 'Morning',
    title: '',
    description: '',
    category: 'Sightseeing',
    durationHours: 2,
    estimatedCost: 0,
    transport: 'Auto / Cab',
    mealSuggestion: '',
    isIndoor: false,
  });

  const openAdd = (dayNum) => {
    setEditingDay(dayNum);
    setEditingActivity(null);
    setDraft({
      slot: 'Morning',
      title: '',
      description: '',
      category: 'Sightseeing',
      durationHours: 2,
      estimatedCost: 300,
      transport: 'Auto / Cab',
      mealSuggestion: 'Local popular café nearby',
      isIndoor: false,
    });
    setModalOpen(true);
  };

  const openEdit = (dayNum, act) => {
    setEditingDay(dayNum);
    setEditingActivity(act);
    setDraft({
      slot: act.slot || 'Morning',
      title: act.title || '',
      description: act.description || '',
      category: act.category || 'Sightseeing',
      durationHours: act.durationHours ?? 2,
      estimatedCost: act.estimatedCost ?? 0,
      transport: act.transport || 'Auto / Cab',
      mealSuggestion: act.mealSuggestion || '',
      isIndoor: Boolean(act.isIndoor),
    });
    setModalOpen(true);
  };

  const persistItinerary = async (nextItinerary, successMsg) => {
    setSaving(true);
    try {
      const res = await api.updateTrip(trip.id, { itinerary: nextItinerary });
      onTripUpdated(res.trip);
      showToast(successMsg, 'success');
    } catch (err) {
      showToast(err.message || 'Could not save itinerary changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveActivity = async (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return;

    const nextItinerary = trip.itinerary.map((day) => {
      if (day.day !== editingDay) return day;
      let acts;
      if (editingActivity) {
        acts = day.activities.map((a) =>
          a.id === editingActivity.id
            ? {
                ...a,
                ...draft,
                durationHours: Number(draft.durationHours) || 1.5,
                estimatedCost: Math.max(0, Number(draft.estimatedCost) || 0),
              }
            : a
        );
      } else {
        acts = [
          ...day.activities,
          {
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...draft,
            durationHours: Number(draft.durationHours) || 1.5,
            estimatedCost: Math.max(0, Number(draft.estimatedCost) || 0),
            lat: trip.coordinates?.lat ? trip.coordinates.lat + (Math.random() - 0.5) * 0.02 : 0,
            lng: trip.coordinates?.lng ? trip.coordinates.lng + (Math.random() - 0.5) * 0.02 : 0,
          },
        ];
      }
      return { ...day, activities: acts };
    });

    setModalOpen(false);
    await persistItinerary(
      nextItinerary,
      editingActivity ? 'Activity updated & budget recalculated.' : 'Activity added & budget recalculated.'
    );
  };

  const handleRemoveActivity = async (dayNum, actId) => {
    const nextItinerary = trip.itinerary.map((day) =>
      day.day === dayNum
        ? { ...day, activities: day.activities.filter((a) => a.id !== actId) }
        : day
    );
    await persistItinerary(nextItinerary, 'Activity removed & budget updated.');
  };

  const handleRegenerate = async (dayNum = null) => {
    setRegenLoading(dayNum ?? 'all');
    try {
      const res = await api.regenerateItinerary(trip.id, dayNum);
      onTripUpdated(res.trip);
      showToast(
        dayNum ? `Regenerated Day ${dayNum} with fresh stops!` : 'Regenerated the entire itinerary!',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Regeneration failed.', 'error');
    } finally {
      setRegenLoading(null);
    }
  };

  const daysToShow =
    selectedDay === 0
      ? trip.itinerary || []
      : (trip.itinerary || []).filter((d) => d.day === selectedDay);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDay(0)}
            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition ${
              selectedDay === 0
                ? 'bg-navy-900 text-white'
                : 'bg-white border border-sand-200 text-slate-600 hover:text-navy-900'
            }`}
          >
            All Days ({trip.itinerary?.length || 0})
          </button>
          {(trip.itinerary || []).map((d) => (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedDay(d.day)}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition ${
                selectedDay === d.day
                  ? 'bg-tealbrand-600 text-white'
                  : 'bg-white border border-sand-200 text-slate-600 hover:text-navy-900'
              }`}
            >
              Day {d.day}
              {(d.weatherSummary?.rainChance || 0) >= 60 && (
                <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={regenLoading !== null || saving}
          onClick={() => handleRegenerate(null)}
          className="inline-flex items-center justify-center gap-2 bg-white hover:bg-sand-100 text-navy-900 border border-sand-200 text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition self-start sm:self-auto"
        >
          {regenLoading === 'all' ? (
            <Loader2 className="h-4 w-4 animate-spin text-tealbrand-600" />
          ) : (
            <RefreshCw className="h-4 w-4 text-tealbrand-600" />
          )}
          Regenerate Entire Itinerary
        </button>
      </div>

      {/* Day Cards */}
      <div className="space-y-6">
        {daysToShow.map((day) => {
          const rainy = (day.weatherSummary?.rainChance || 0) >= 60;
          return (
            <section
              key={day.day}
              className="bg-white rounded-2xl border border-sand-200 shadow-soft overflow-hidden"
            >
              <div className="px-5 sm:px-6 py-4 bg-sand-50 border-b border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center justify-center bg-navy-900 text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                      Day {day.day}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {formatDateShort(day.date)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        rainy
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-tealbrand-50 text-tealbrand-800'
                      }`}
                    >
                      {rainy ? <CloudRain className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                      {day.weatherSummary?.tempC ?? 24}°C · {day.weatherSummary?.rainChance ?? 15}% rain
                      <span className="opacity-70">
                        ({day.weatherSummary?.source === 'openweathermap-live' ? 'Live' : 'Est.'})
                      </span>
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-navy-900 mt-1.5">{day.theme}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-navy-800 bg-white border border-sand-200 px-3 py-1.5 rounded-xl">
                    Est. {formatINR(day.dayEstimatedCost)}/person
                  </span>
                  <button
                    type="button"
                    disabled={regenLoading !== null}
                    onClick={() => handleRegenerate(day.day)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 bg-white hover:bg-sand-100 border border-sand-200 px-3 py-1.5 rounded-xl transition"
                  >
                    {regenLoading === day.day ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5 text-tealbrand-600" />
                    )}
                    Regen Day
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdd(day.day)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-tealbrand-600 hover:bg-tealbrand-700 px-3 py-1.5 rounded-xl transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Activity
                  </button>
                </div>
              </div>

              {rainy && day.weatherSummary?.alert && (
                <div className="px-6 py-2.5 bg-terra-50 border-b border-terra-100 text-xs text-navy-900 flex items-center gap-2">
                  <CloudRain className="h-4 w-4 shrink-0 text-terra-600" />
                  <span>
                    <strong className="text-terra-700">Weather note:</strong> {day.weatherSummary.alert} Visit the{' '}
                    <strong>Smart Adjust</strong> tab to swap outdoor stops indoors.
                  </span>
                </div>
              )}

              <div className="p-5 sm:p-6 divide-y divide-sand-200">
                {(day.activities || []).length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    No activities scheduled yet. Click &ldquo;Add Activity&rdquo; to plan this day.
                  </p>
                ) : (
                  day.activities.map((act) => (
                    <div
                      key={act.id}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4"
                    >
                      <div className="sm:w-28 shrink-0 flex sm:flex-col items-center sm:items-start gap-2">
                        <span
                          className={`text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded ${
                            act.slot === 'Morning'
                              ? 'bg-sand-100 text-navy-800 border border-sand-200'
                              : act.slot === 'Afternoon'
                                ? 'bg-terra-50 text-terra-700 border border-terra-100'
                                : 'bg-navy-50 text-navy-900 border border-navy-100'
                          }`}
                        >
                          {act.slot}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                            act.isIndoor
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-sand-100 text-slate-600'
                          }`}
                        >
                          {act.isIndoor ? 'Indoor-safe' : 'Outdoor'}
                        </span>
                      </div>

                      <div className="flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold text-navy-900">{act.title}</h3>
                            <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                              {act.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(day.day, act)}
                              aria-label={`Edit ${act.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-sand-100 transition"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveActivity(day.day, act.id)}
                              aria-label={`Remove ${act.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-tealbrand-600" />
                            {act.durationHours}h suggested
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                            <Wallet className="h-3.5 w-3.5 text-tealbrand-600" />
                            {act.estimatedCost === 0
                              ? 'Free entry'
                              : `${formatINR(act.estimatedCost)} est./person`}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Car className="h-3.5 w-3.5 text-tealbrand-600" />
                            {act.transport}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-tealbrand-600" />
                            {act.category}
                          </span>
                        </div>

                        {act.mealSuggestion && (
                          <div className="inline-flex items-center gap-1.5 text-xs bg-sand-50 border border-sand-200 px-3 py-1.5 rounded-lg text-slate-700">
                            <Utensils className="h-3.5 w-3.5 text-tealbrand-600 shrink-0" />
                            <span>
                              <strong className="text-navy-900">Meal idea:</strong> {act.mealSuggestion}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add / Edit Activity Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingActivity ? `Edit Day ${editingDay} Activity` : `Add Activity to Day ${editingDay}`}
        subtitle="Budget totals recalculate automatically after saving."
      >
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="act-slot" className="block text-xs font-semibold text-navy-900 mb-1">
                Time Slot
              </label>
              <select
                id="act-slot"
                value={draft.slot}
                onChange={(e) => setDraft((d) => ({ ...d, slot: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sand-200 bg-white text-sm"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="act-cat" className="block text-xs font-semibold text-navy-900 mb-1">
                Category
              </label>
              <input
                id="act-cat"
                type="text"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="act-title" className="block text-xs font-semibold text-navy-900 mb-1">
              Activity / Attraction Name *
            </label>
            <input
              id="act-title"
              type="text"
              required
              autoFocus
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="e.g. Rooftop Sunset Dinner"
              className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
            />
          </div>

          <div>
            <label htmlFor="act-desc" className="block text-xs font-semibold text-navy-900 mb-1">
              Description
            </label>
            <textarea
              id="act-desc"
              rows={2}
              value={draft.description}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="act-dur" className="block text-xs font-semibold text-navy-900 mb-1">
                Duration (hrs)
              </label>
              <input
                id="act-dur"
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                value={draft.durationHours}
                onChange={(e) => setDraft((d) => ({ ...d, durationHours: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
              />
            </div>
            <div>
              <label htmlFor="act-cost" className="block text-xs font-semibold text-navy-900 mb-1">
                Est. Cost (₹/person)
              </label>
              <input
                id="act-cost"
                type="number"
                min="0"
                step="50"
                value={draft.estimatedCost}
                onChange={(e) => setDraft((d) => ({ ...d, estimatedCost: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
              />
            </div>
            <div>
              <label htmlFor="act-trans" className="block text-xs font-semibold text-navy-900 mb-1">
                Transport
              </label>
              <input
                id="act-trans"
                type="text"
                value={draft.transport}
                onChange={(e) => setDraft((d) => ({ ...d, transport: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="act-meal" className="block text-xs font-semibold text-navy-900 mb-1">
              Meal Suggestion
            </label>
            <input
              id="act-meal"
              type="text"
              value={draft.mealSuggestion}
              onChange={(e) => setDraft((d) => ({ ...d, mealSuggestion: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-navy-900 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isIndoor}
              onChange={(e) => setDraft((d) => ({ ...d, isIndoor: e.target.checked }))}
              className="rounded border-sand-200 text-tealbrand-600 focus:ring-tealbrand-500"
            />
            Indoor-safe (suitable during rain alerts)
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-sand-100 rounded-xl hover:bg-sand-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-tealbrand-600 hover:bg-tealbrand-700 rounded-xl"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Activity
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
