import { useState } from 'react';
import {
  CloudRain,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ProposalCard } from '../../components/ProposalCard';
import { formatINR, TRANSPORT_OPTIONS, TRAVEL_STYLES } from '../../utils/format';

export function AdjustTab({ trip, onTripUpdated }) {
  const { showToast } = useToast();
  const [proposal, setProposal] = useState(null);
  const [runningMode, setRunningMode] = useState(null);
  const [applying, setApplying] = useState(false);

  const [whatIf, setWhatIf] = useState({
    days: trip.durationDays,
    transportPreference: trip.transportPreference,
    travelStyle: trip.travelStyle,
    targetBudget: trip.budget,
    destination: trip.destination,
  });

  const runProposal = async (mode, extra = {}) => {
    setRunningMode(mode);
    try {
      const res = await api.generateProposal(trip.id, { mode, ...extra });
      setProposal(res.proposal);
      showToast(`${res.proposal.title} ready for your approval.`, 'info');
    } catch (err) {
      showToast(err.message || 'Could not simulate adjustment.', 'error');
    } finally {
      setRunningMode(null);
    }
  };

  const handleApprove = async (prop) => {
    setApplying(true);
    try {
      const res = await api.applyProposal(trip.id, prop.proposedPatch);
      onTripUpdated(res.trip);
      setWhatIf({
        days: res.trip.durationDays,
        transportPreference: res.trip.transportPreference,
        travelStyle: res.trip.travelStyle,
        targetBudget: res.trip.budget,
        destination: res.trip.destination,
      });
      setProposal(null);
      showToast('Approved plan adjustment applied and saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to apply adjustment.', 'error');
    } finally {
      setApplying(false);
    }
  };

  const rainyDay = (trip.itinerary || []).find((d) => (d.weatherSummary?.rainChance || 0) >= 60);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="max-w-2xl">
        <h2 className="text-xl font-bold text-navy-900">Smart Plan Adjustment &amp; What-If Lab</h2>
        <p className="text-sm text-slate-600 mt-1">
          Every adjustment runs real calculations and shows you a side-by-side diff before changing
          your saved trip.
        </p>
      </div>

      {/* Quick Scenario Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-sand-200 shadow-soft p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="h-10 w-10 rounded-md bg-terra-50 text-terra-600 border border-terra-100 flex items-center justify-center shrink-0">
              <CloudRain className="h-5 w-5" />
            </div>
            {rainyDay && (
              <span className="text-[11px] font-medium bg-terra-50 text-terra-700 border border-terra-100 px-2.5 py-0.5 rounded-md">
                Day {rainyDay.day} alert ({rainyDay.weatherSummary.rainChance}% rain)
              </span>
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Scenario 1: Bad Weather Protection
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Detects outdoor activities affected by rain forecasts and proposes indoor museum,
              workshop, or cultural swaps with updated cost estimates.
            </p>
          </div>
          <button
            type="button"
            disabled={runningMode !== null}
            onClick={() => runProposal('weather', { day: rainyDay?.day || 2 })}
            className="w-full inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold text-sm py-2.5 rounded-xl transition"
          >
            {runningMode === 'weather' && <Loader2 className="h-4 w-4 animate-spin" />}
            Prepare Rain-Safe Plan (Day {rainyDay?.day || Math.min(2, trip.durationDays)})
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-sand-200 shadow-soft p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="h-11 w-11 rounded-xl bg-tealbrand-50 text-tealbrand-700 flex items-center justify-center shrink-0">
              <TrendingDown className="h-5 w-5" />
            </div>
            {trip.expenses?.overBudget && (
              <span className="text-[11px] font-semibold bg-red-100 text-red-800 px-2.5 py-1 rounded-full">
                +{formatINR(trip.expenses.excessAmount)} Over Cap
              </span>
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Scenario 2: Budget Rescue Mode
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Audits expensive categories, switches transport or lodging tiers, trims pricey guided
              passes, and targets your {formatINR(trip.budget)} cap.
            </p>
          </div>
          <button
            type="button"
            disabled={runningMode !== null}
            onClick={() => runProposal('budget-rescue', { targetBudget: trip.budget })}
            className="w-full inline-flex items-center justify-center gap-2 bg-tealbrand-600 hover:bg-tealbrand-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 rounded-xl transition"
          >
            {runningMode === 'budget-rescue' && <Loader2 className="h-4 w-4 animate-spin" />}
            Run Budget Rescue Mode
          </button>
        </div>
      </div>

      {/* Scenario 3: What-If Simulator */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runProposal('what-if', {
            days: Number(whatIf.days),
            transportPreference: whatIf.transportPreference,
            travelStyle: whatIf.travelStyle,
            targetBudget: Number(whatIf.targetBudget),
            destination: whatIf.destination,
          });
        }}
        className="bg-white rounded-2xl border border-sand-200 shadow-card p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-navy-900 text-tealbrand-200 flex items-center justify-center">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Scenario 3: What-If Travel Planning Simulator
            </h3>
            <p className="text-xs text-slate-500">
              Test changing duration, transport, budget, style, or destination before committing.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="wi-dest" className="block text-xs font-semibold text-navy-900 mb-1">
              Destination
            </label>
            <input
              id="wi-dest"
              type="text"
              value={whatIf.destination}
              onChange={(e) => setWhatIf((w) => ({ ...w, destination: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
            />
          </div>

          <div>
            <label htmlFor="wi-days" className="block text-xs font-semibold text-navy-900 mb-1">
              Trip Days
            </label>
            <input
              id="wi-days"
              type="number"
              min={1}
              max={14}
              value={whatIf.days}
              onChange={(e) => setWhatIf((w) => ({ ...w, days: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
            />
          </div>

          <div>
            <label htmlFor="wi-trans" className="block text-xs font-semibold text-navy-900 mb-1">
              Transport
            </label>
            <select
              id="wi-trans"
              value={whatIf.transportPreference}
              onChange={(e) =>
                setWhatIf((w) => ({ ...w, transportPreference: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-sand-200 bg-white text-sm"
            >
              {TRANSPORT_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wi-style" className="block text-xs font-semibold text-navy-900 mb-1">
              Travel Style
            </label>
            <select
              id="wi-style"
              value={whatIf.travelStyle}
              onChange={(e) => setWhatIf((w) => ({ ...w, travelStyle: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sand-200 bg-white text-sm"
            >
              {TRAVEL_STYLES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wi-budget" className="block text-xs font-semibold text-navy-900 mb-1">
              Budget Cap (₹)
            </label>
            <input
              id="wi-budget"
              type="number"
              min={2000}
              step={1000}
              value={whatIf.targetBudget}
              onChange={(e) => setWhatIf((w) => ({ ...w, targetBudget: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sand-200 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={runningMode !== null}
            className="inline-flex items-center gap-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold text-sm px-6 py-2.5 rounded-xl transition"
          >
            {runningMode === 'what-if' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-tealbrand-200" />
            )}
            Simulate What-If Changes
          </button>
        </div>
      </form>

      {/* Proposed Changes Approval Card */}
      {proposal && (
        <ProposalCard
          proposal={proposal}
          onApprove={handleApprove}
          onDismiss={() => setProposal(null)}
          applying={applying}
        />
      )}
    </div>
  );
}
