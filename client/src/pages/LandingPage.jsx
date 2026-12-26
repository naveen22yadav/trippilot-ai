import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CloudRain,
  Compass,
  Luggage,
  Map as MapIcon,
  MessageSquareText,
  TrendingDown,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FALLBACK_IMAGE, formatINR } from '../utils/format';

export function LandingPage() {
  const [destinations, setDestinations] = useState([]);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const { isAuthenticated, loginDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .catalogDestinations()
      .then((res) => setDestinations((res.destinations || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  const handleTryDemo = async () => {
    if (isAuthenticated) {
      navigate('/dashboard');
      return;
    }
    setLoadingDemo(true);
    try {
      await loginDemo();
      showToast('Loaded demo workspace with Jaipur and Goa itineraries.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err.message || 'Unable to start demo session.', 'error');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="bg-sand-50">
      {/* HERO — Editorial Split Layout */}
      <section className="bg-white border-b border-sand-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tealbrand-600">
              Travel Planning &amp; Itinerary Operations
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.75rem] font-normal text-navy-900 leading-[1.06] tracking-[-0.02em]">
              Your journey, thoughtfully planned and managed.
            </h1>

            <p className="text-base sm:text-[17px] text-navy-500 leading-relaxed max-w-xl">
              TripPilot AI builds structured day-by-day itineraries, tracks every rupee across six
              cost categories, maps your routes, and proposes practical alternatives when weather
              or budgets shift.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/plan"
                className="inline-flex items-center gap-2 bg-navy-900 hover:bg-navy-800 text-white text-sm font-medium px-6 py-3.5 rounded-md transition"
              >
                Plan My Trip
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/recommend"
                className="inline-flex items-center gap-2 bg-white hover:bg-sand-100 text-navy-900 text-sm font-medium px-5 py-3.5 rounded-md border border-sand-200 transition"
              >
                Find a Destination
              </Link>
              <button
                type="button"
                onClick={handleTryDemo}
                disabled={loadingDemo}
                className="inline-flex items-center gap-1 text-sm font-medium text-tealbrand-600 hover:text-tealbrand-800 px-2 py-2 transition"
              >
                {loadingDemo ? 'Opening demo...' : 'Open live demo'}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="pt-6 border-t border-sand-200 grid grid-cols-3 gap-6 max-w-md">
              <div>
                <p className="text-lg font-semibold text-navy-900">10+</p>
                <p className="text-xs text-navy-500 mt-0.5">Curated regions</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-navy-900">6</p>
                <p className="text-xs text-navy-500 mt-0.5">Budget categories</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-navy-900">100%</p>
                <p className="text-xs text-navy-500 mt-0.5">Approval-gated edits</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-7">
                <div className="rounded-lg overflow-hidden border border-sand-200 aspect-[4/5] bg-sand-100">
                  <img
                    src="https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80"
                    alt="Jaipur palace architecture"
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="col-span-5 flex flex-col gap-4 pt-6">
                <div className="rounded-lg overflow-hidden border border-sand-200 aspect-[4/3] bg-sand-100">
                  <img
                    src="https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80"
                    alt="Goa coastline"
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="bg-white rounded-lg p-4 border border-sand-200 shadow-soft space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase tracking-[0.1em] text-navy-500">
                      Plan Monitor
                    </span>
                    <CloudRain className="h-3.5 w-3.5 text-tealbrand-600" />
                  </div>
                  <p className="text-sm font-medium text-navy-900 leading-snug">
                    Day 2 rain risk detected. Indoor gallery swaps ready for review.
                  </p>
                  <div className="flex items-center justify-between pt-2 text-xs border-t border-sand-200">
                    <span className="text-navy-500">Net budget impact</span>
                    <span className="font-semibold text-tealbrand-700">-₹540 est.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-sand-200">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-500">
              Curated Destinations
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-navy-900 mt-1">
              Popular routes to start from
            </h2>
          </div>
          <Link
            to="/recommend"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 hover:text-tealbrand-600 transition"
          >
            Match by budget &amp; season
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {destinations.map((dest) => (
            <Link
              key={dest.slug}
              to={`/plan?destination=${encodeURIComponent(dest.name)}`}
              className="group flex flex-col"
            >
              <div className="relative h-56 rounded-lg overflow-hidden bg-sand-100 border border-sand-200">
                <img
                  src={dest.heroImage}
                  alt={dest.name}
                  loading="lazy"
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                />
              </div>
              <div className="pt-4 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-navy-900 group-hover:text-tealbrand-600 transition">
                    {dest.name}
                  </h3>
                  <span className="text-xs text-navy-500">{dest.state}</span>
                </div>
                <p className="text-sm text-navy-500 mt-1.5 line-clamp-2 flex-1">{dest.tagline}</p>
                <div className="flex items-center justify-between text-xs pt-3 mt-3 border-t border-sand-200 text-navy-700">
                  <span>{dest.idealDays} days recommended</span>
                  <span className="font-semibold text-navy-900">
                    ~{formatINR(dest.avgDailyCost?.Moderate || 4500)} / day
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white border-y border-sand-200 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-500">
              Workflow
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-navy-900 mt-1">
              Three steps from brief to managed itinerary
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-0 border border-sand-200 rounded-lg overflow-hidden divide-y md:divide-y-0 md:divide-x divide-sand-200 bg-white">
            {[
              {
                step: '01',
                title: 'Define parameters',
                desc: 'Set your origin, destination, dates, travellers, INR budget cap, interests, and preferred transport mode.',
              },
              {
                step: '02',
                title: 'Generate & audit',
                desc: 'Receive a day-by-day schedule, six-category expense breakdown, route map with distances, and packing checklist.',
              },
              {
                step: '03',
                title: 'Adjust with approval',
                desc: 'Simulate weather swaps, budget reductions, or extra days. Inspect every cost delta before saving changes.',
              },
            ].map((item) => (
              <div key={item.step} className="p-7 sm:p-8 space-y-3">
                <span className="text-xs font-semibold tracking-[0.14em] text-tealbrand-600">
                  {item.step}
                </span>
                <h3 className="text-lg font-semibold text-navy-900">{item.title}</h3>
                <p className="text-sm text-navy-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-xl mb-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-500">
            Capabilities
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-navy-900 mt-1">
            Built for decisions, not just conversation
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {[
            {
              icon: TrendingDown,
              title: 'Budget Rescue Mode',
              desc: 'Flags over-budget categories and drafts lower-cost transport, lodging, and activity swaps with exact INR savings.',
            },
            {
              icon: CalendarClock,
              title: 'What-If Scenario Lab',
              desc: 'Model changes to trip length, destination, travel tier, or transport before committing edits to your plan.',
            },
            {
              icon: CloudRain,
              title: 'Weather-Aware Replanning',
              desc: 'Identifies outdoor stops facing rain risk and prepares indoor museum, craft, or dining replacements.',
            },
            {
              icon: MapIcon,
              title: 'Route & Proximity Map',
              desc: 'Plots hotels and daily stops on an interactive map with Haversine leg distances and travel-time estimates.',
            },
            {
              icon: MessageSquareText,
              title: 'Tool-Connected Assistant',
              desc: 'Responds inside trip context and prepares structured itinerary or budget proposals rather than plain text advice.',
            },
            {
              icon: Luggage,
              title: 'Context Packing Lists',
              desc: 'Auto-builds a persistent checklist scaled to duration, forecast temperatures, rain chance, and activities.',
            },
          ].map((feat) => (
            <div key={feat.title} className="space-y-3 border-t border-sand-200 pt-5">
              <feat.icon className="h-5 w-5 text-navy-900" strokeWidth={1.7} />
              <h3 className="text-base font-semibold text-navy-900">{feat.title}</h3>
              <p className="text-sm text-navy-500 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CLOSING BAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-navy-900 text-white rounded-xl p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              Ready to plan
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-tight">
              Structured travel management, without spreadsheets or guesswork.
            </h2>
            <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
              Every cost and schedule change is schema-validated, clearly labelled as an estimate in
              demo mode, and requires your approval before saving.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/plan"
              className="inline-flex items-center gap-2 bg-white hover:bg-sand-100 text-navy-900 text-sm font-medium px-6 py-3 rounded-md transition"
            >
              Start planning
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 bg-navy-800 hover:bg-navy-700 text-white text-sm font-medium px-5 py-3 rounded-md border border-navy-700 transition"
            >
              Create account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
