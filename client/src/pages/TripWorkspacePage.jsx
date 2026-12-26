import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CloudRain,
  Loader2,
  Luggage,
  Map as MapIcon,
  MessageSquareText,
  SlidersHorizontal,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { FALLBACK_IMAGE, formatDateShort, formatINR } from '../utils/format';
import { ItineraryTab } from './workspace/ItineraryTab';
import { BudgetTab } from './workspace/BudgetTab';
import { MapTab } from './workspace/MapTab';
import { AssistantTab } from './workspace/AssistantTab';
import { AdjustTab } from './workspace/AdjustTab';
import { PackingTab } from './workspace/PackingTab';

const TABS = [
  { id: 'itinerary', label: 'Itinerary', icon: Calendar },
  { id: 'budget', label: 'Budget', icon: Wallet },
  { id: 'map', label: 'Map', icon: MapIcon },
  { id: 'assistant', label: 'AI Assistant', icon: MessageSquareText },
  { id: 'adjust', label: 'Smart Adjust', icon: SlidersHorizontal },
  { id: 'packing', label: 'Packing', icon: Luggage },
];

export function TripWorkspacePage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('itinerary');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getTrip(id)
      .then((res) => {
        if (active) setTrip(res.trip);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Trip not found.', 'error');
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusChange = async (nextStatus) => {
    try {
      const res = await api.updateTrip(trip.id, { status: nextStatus });
      setTrip(res.trip);
      showToast(`Trip marked as ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not update status.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="h-7 w-7 animate-spin text-tealbrand-600" />
        <p className="text-sm">Loading your trip workspace...</p>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-navy-900">Trip not found</h1>
        <p className="text-sm text-slate-600">
          This trip may have been deleted or belongs to another account.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 bg-navy-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const hasRainAlert = (trip.itinerary || []).some((d) => (d.weatherSummary?.rainChance || 0) >= 60);

  return (
    <div className="bg-sand-50 min-h-[85vh]">
      {/* Trip Hero Header */}
      <div className="bg-white border-b border-sand-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              All Trips
            </Link>

            <div className="flex items-center gap-2">
              <label htmlFor="trip-status" className="sr-only">Trip Status</label>
              <select
                id="trip-status"
                value={trip.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="text-xs font-semibold bg-sand-50 border border-sand-200 text-navy-900 px-3 py-1.5 rounded-lg"
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Planned">Planned</option>
                <option value="Completed">Completed</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center gap-5 pb-6">
            <img
              src={trip.heroImage || FALLBACK_IMAGE}
              alt={trip.destination}
              onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
              className="h-20 w-28 sm:h-24 sm:w-32 rounded-2xl object-cover shadow-soft shrink-0 bg-navy-100"
            />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 truncate">
                  {trip.title}
                </h1>
                {trip.expenses?.overBudget && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('budget')}
                    className="inline-flex items-center gap-1 text-xs font-medium bg-terra-50 text-terra-700 border border-terra-100 px-2.5 py-0.5 rounded-md hover:bg-terra-100 transition"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Budget review needed
                  </button>
                )}
                {hasRainAlert && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('adjust')}
                    className="inline-flex items-center gap-1 text-xs font-medium bg-sand-100 text-navy-800 border border-sand-200 px-2.5 py-0.5 rounded-md hover:bg-sand-200 transition"
                  >
                    <CloudRain className="h-3.5 w-3.5 text-tealbrand-600" />
                    Rain alert
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-600">
                <span>
                  {trip.origin} → <strong className="text-navy-900">{trip.destination}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-tealbrand-600" />
                  {formatDateShort(trip.startDate)} – {formatDateShort(trip.endDate)} ({trip.durationDays}d)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-tealbrand-600" />
                  {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wallet className="h-3.5 w-3.5 text-tealbrand-600" />
                  {formatINR(trip.expenses?.total)} est. / {formatINR(trip.budget)} cap
                </span>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <nav
            aria-label="Trip workspace sections"
            className="flex gap-1 overflow-x-auto -mb-px"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition ${
                    active
                      ? 'border-tealbrand-600 text-tealbrand-700'
                      : 'border-transparent text-slate-500 hover:text-navy-900 hover:border-sand-200'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'itinerary' && (
          <ItineraryTab trip={trip} onTripUpdated={setTrip} />
        )}
        {activeTab === 'budget' && (
          <BudgetTab trip={trip} onTripUpdated={setTrip} />
        )}
        {activeTab === 'map' && <MapTab trip={trip} />}
        {activeTab === 'assistant' && (
          <AssistantTab trip={trip} onTripUpdated={setTrip} />
        )}
        {activeTab === 'adjust' && (
          <AdjustTab trip={trip} onTripUpdated={setTrip} />
        )}
        {activeTab === 'packing' && <PackingTab trip={trip} />}
      </div>
    </div>
  );
}
