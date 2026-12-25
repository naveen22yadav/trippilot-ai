import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, Loader2, MapPin, Sparkles, Wallet } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { FALLBACK_IMAGE, formatINR, INTEREST_OPTIONS } from '../utils/format';

const SEASONS = ['Winter', 'Summer', 'Spring', 'Autumn', 'Monsoon'];

export function RecommendPage() {
  const [origin, setOrigin] = useState('Bengaluru');
  const [budget, setBudget] = useState('30000');
  const [days, setDays] = useState('4');
  const [season, setSeason] = useState('Winter');
  const [activities, setActivities] = useState(['History', 'Food']);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [aiSummary, setAiSummary] = useState('');
  const [source, setSource] = useState('');
  const { showToast } = useToast();
  const navigate = useNavigate();

  const toggleActivity = (item) => {
    setActivities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.recommend({
        origin,
        budget: Number(budget),
        days: Number(days),
        season,
        activities,
      });
      setResults(res.recommendations || []);
      setAiSummary(res.aiSummary || '');
      setSource(res.source || 'demo-rule-agent');
      showToast('AI ranked your top destination matches!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not generate recommendations.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const selectDestination = (rec) => {
    const params = new URLSearchParams({
      destination: rec.name,
      origin,
      budget: String(budget),
      days: String(rec.recommendedDuration || days),
      style: rec.recommendedStyle || 'Moderate',
    });
    navigate(`/plan?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tealbrand-600">
          Destination Finder
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-navy-900">
          Not sure where to go next?
        </h1>
        <p className="text-slate-600 text-sm sm:text-base">
          Tell TripPilot AI your budget, time window, season, and vibe. It evaluates destination
          fit, estimated expenses, and seasonal suitability to shortlist your best matches.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-6"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="rec-origin" className="block text-sm font-medium text-navy-900 mb-1.5">
              Starting Location
            </label>
            <input
              id="rec-origin"
              type="text"
              required
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Mumbai"
              className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            />
          </div>

          <div>
            <label htmlFor="rec-budget" className="block text-sm font-medium text-navy-900 mb-1.5">
              Budget (INR)
            </label>
            <input
              id="rec-budget"
              type="number"
              required
              min={2000}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            />
          </div>

          <div>
            <label htmlFor="rec-days" className="block text-sm font-medium text-navy-900 mb-1.5">
              Available Days
            </label>
            <input
              id="rec-days"
              type="number"
              required
              min={1}
              max={21}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="field-input w-full px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            />
          </div>

          <div>
            <label htmlFor="rec-season" className="block text-sm font-medium text-navy-900 mb-1.5">
              Travel Season
            </label>
            <select
              id="rec-season"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-navy-900 mb-2">Preferred Activities</span>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const active = activities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleActivity(item)}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                    active
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-sand-50 text-slate-700 border-sand-200 hover:border-tealbrand-500'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            All recommendation costs are demo INR estimates per traveller including buffer transit.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 bg-tealbrand-600 hover:bg-tealbrand-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl shadow-sm transition"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Matches...
              </>
            ) : (
              <>
                <Compass className="h-4 w-4" />
                Recommend Destinations
              </>
            )}
          </button>
        </div>
      </form>

      {results && (
        <div className="space-y-6 animate-fade-up">
          <div className="bg-white border border-sand-200 border-l-4 border-l-navy-900 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-soft">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.12em] text-navy-500 font-semibold">
                Analysis · {source.startsWith('demo') ? 'Demo rule engine' : source}
              </p>
              <p className="text-sm sm:text-base text-navy-900 leading-relaxed">{aiSummary}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {results.map((rec, idx) => (
              <div
                key={rec.slug}
                className="bg-white rounded-2xl border border-sand-200 shadow-card overflow-hidden flex flex-col"
              >
                <div className="relative h-48 bg-navy-100 overflow-hidden">
                  <img
                    src={rec.heroImage}
                    alt={rec.name}
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-navy-900/85 text-white text-xs font-bold px-3 py-1 rounded-full">
                    #{idx + 1} Match · {rec.matchScore}%
                  </span>
                  <span
                    className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${
                      rec.fitsBudget
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {rec.fitsBudget ? 'Fits Budget' : 'Stretch Budget'}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col space-y-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-xl font-bold text-navy-900">{rec.name}</h2>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {rec.state}, {rec.country}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5">{rec.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-sand-50 rounded-xl p-3 border border-sand-200 text-sm">
                    <div className="flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-tealbrand-600 shrink-0" />
                      <div>
                        <span className="block text-[11px] text-slate-500">Est. Expense (Demo)</span>
                        <span className="font-bold text-navy-900">{formatINR(rec.estimatedExpenses)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-tealbrand-600 shrink-0" />
                      <div>
                        <span className="block text-[11px] text-slate-500">Ideal Duration</span>
                        <span className="font-bold text-navy-900">{rec.recommendedDuration} days</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-sm bg-tealbrand-50/70 border border-tealbrand-100 rounded-xl p-3 text-navy-900">
                    <span className="font-semibold text-tealbrand-800">Why it suits you: </span>
                    {rec.whyItSuits}
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                      Top Attractions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {rec.attractions.map((a) => (
                        <span
                          key={a}
                          className="text-xs bg-sand-100 text-navy-800 px-2.5 py-1 rounded-full"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => selectDestination(rec)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 text-white font-semibold py-2.5 rounded-xl transition text-sm"
                    >
                      Select {rec.name} &amp; Plan Trip
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
