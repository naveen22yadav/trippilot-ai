import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { FALLBACK_IMAGE, formatDateShort, formatINR } from '../utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [summary, setSummary] = useState({
    totalTrips: 0,
    upcomingCount: 0,
    completedCount: 0,
    totalEstimatedSpend: 0,
  });
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTrips = async () => {
    setLoading(true);
    try {
      const res = await api.listTrips();
      setTrips(res.trips || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      showToast(err.message || 'Could not load trips.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteTrip(deleteTarget.id);
      setTrips((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
      loadTrips();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredTrips = trips.filter((t) => {
    if (filter === 'All') return true;
    if (filter === 'Upcoming') return t.status === 'Upcoming' || t.status === 'Planned';
    return t.status === filter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-tealbrand-700">
            Travel Workspace
          </p>
          <h1 className="text-3xl font-bold text-navy-900 mt-1">
            Welcome, {user?.name?.split(' ')[0] || 'Traveller'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage upcoming journeys, revisit past itineraries, and track estimated travel spend.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/recommend"
            className="inline-flex items-center gap-2 bg-white hover:bg-sand-100 text-navy-900 font-semibold text-sm px-4 py-2.5 rounded-xl border border-sand-200 transition"
          >
            <Compass className="h-4 w-4 text-tealbrand-600" />
            Discover
          </Link>
          <Link
            to="/plan"
            className="inline-flex items-center gap-2 bg-tealbrand-600 hover:bg-tealbrand-700 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            Plan New Trip
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Saved Trips', value: summary.totalTrips, icon: MapPin },
          { label: 'Upcoming Journeys', value: summary.upcomingCount, icon: Calendar },
          { label: 'Completed History', value: summary.completedCount, icon: Users },
          {
            label: 'Total Est. Expenses',
            value: formatINR(summary.totalEstimatedSpend),
            icon: Wallet,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-sand-200 p-5 shadow-soft flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs text-slate-500 font-medium">{card.label}</p>
              <p className="font-display text-2xl font-bold text-navy-900 mt-1">{card.value}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-tealbrand-50 text-tealbrand-700 flex items-center justify-center shrink-0">
              <card.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 border-b border-sand-200 pb-3">
        {['All', 'Upcoming', 'Completed'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              filter === tab
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-sand-100 hover:text-navy-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Trips Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-7 w-7 animate-spin text-tealbrand-600" />
          <p className="text-sm">Loading your trips...</p>
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="bg-white rounded-3xl border border-sand-200 p-12 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-tealbrand-50 text-tealbrand-700 flex items-center justify-center mx-auto">
            <Compass className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-navy-900">No trips found in this view</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Create your first AI-managed itinerary or let TripPilot AI recommend a destination
            tailored to your budget.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to="/plan"
              className="bg-tealbrand-600 hover:bg-tealbrand-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition"
            >
              Plan My Trip
            </Link>
            <Link
              to="/recommend"
              className="bg-sand-100 hover:bg-sand-200 text-navy-900 font-semibold px-5 py-2.5 rounded-xl text-sm transition"
            >
              Find a Destination
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrips.map((trip) => (
            <article
              key={trip.id}
              className="bg-white rounded-2xl border border-sand-200 shadow-soft hover:shadow-card transition overflow-hidden flex flex-col"
            >
              <div className="relative h-44 bg-navy-100 overflow-hidden">
                <img
                  src={trip.heroImage || FALLBACK_IMAGE}
                  alt={trip.destination}
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    trip.status === 'Completed'
                      ? 'bg-slate-900/80 text-white'
                      : 'bg-tealbrand-600 text-white'
                  }`}
                >
                  {trip.status}
                </span>
                {trip.expenses?.overBudget && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 bg-white/95 text-terra-700 border border-terra-100 text-xs font-medium px-2.5 py-0.5 rounded-md">
                    <AlertTriangle className="h-3 w-3" />
                    Over budget
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-navy-900 truncate">{trip.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {trip.origin} → {trip.destination} · {trip.durationDays} days · {trip.travellers}{' '}
                    traveller{trip.travellers > 1 ? 's' : ''}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDateShort(trip.startDate)} – {formatDateShort(trip.endDate)}
                  </p>
                </div>

                <div className="bg-sand-50 rounded-xl p-3 border border-sand-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Est. Total (Demo)</span>
                    <span className="font-bold text-navy-900">
                      {formatINR(trip.expenses?.total)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Budget Cap</span>
                    <span className="font-medium text-slate-700">{formatINR(trip.budget)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-sand-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        trip.expenses?.overBudget ? 'bg-amber-500' : 'bg-tealbrand-600'
                      }`}
                      style={{
                        width: `${Math.min(100, trip.expenses?.utilizationPercent || 0)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(trip)}
                    aria-label={`Delete ${trip.title}`}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <Link
                    to={`/trips/${trip.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold py-2.5 rounded-xl transition"
                  >
                    Open Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete trip?"
        subtitle="This will remove the itinerary, budget breakdown, chat history, and packing list."
        footer={
          <>
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 text-sm font-medium text-navy-900 bg-white border border-sand-200 rounded-xl hover:bg-sand-100 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-xl transition"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Trip
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently delete{' '}
          <strong className="text-navy-900">{deleteTarget?.title}</strong>?
        </p>
      </Modal>
    </div>
  );
}
