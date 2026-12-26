import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ProposalCard } from '../../components/ProposalCard';
import { formatINR } from '../../utils/format';

const COLORS = ['#141413', '#1E4F42', '#5C6F68', '#8F8A7E', '#A64B2F', '#C8C3B9'];

export function BudgetTab({ trip, onTripUpdated }) {
  const { showToast } = useToast();
  const [proposal, setProposal] = useState(null);
  const [loadingRescue, setLoadingRescue] = useState(false);
  const [applying, setApplying] = useState(false);

  const expenses = trip.expenses || {};
  const breakdown = [
    { name: 'Transport', value: expenses.transportation || 0 },
    { name: 'Accommodation', value: expenses.accommodation || 0 },
    { name: 'Food', value: expenses.food || 0 },
    { name: 'Activities', value: expenses.activities || 0 },
    { name: 'Misc', value: expenses.miscellaneous || 0 },
    { name: 'Reserve (8%)', value: expenses.emergencyReserve || 0 },
  ];

  const handleBudgetRescue = async () => {
    setLoadingRescue(true);
    try {
      const res = await api.generateProposal(trip.id, {
        mode: 'budget-rescue',
        targetBudget: trip.budget,
      });
      setProposal(res.proposal);
      showToast('Budget Rescue plan ready — review before applying.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not run Budget Rescue Mode.', 'error');
    } finally {
      setLoadingRescue(false);
    }
  };

  const handleApprove = async (prop) => {
    setApplying(true);
    try {
      const res = await api.applyProposal(trip.id, prop.proposedPatch);
      onTripUpdated(res.trip);
      setProposal(null);
      showToast('Budget Rescue changes approved and saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not apply changes.', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-sand-200 shadow-soft">
          <p className="text-xs font-medium text-slate-500">Total Estimated Cost</p>
          <p className="font-display text-2xl font-bold text-navy-900 mt-1">
            {formatINR(expenses.total)}
          </p>
          <span className="text-[11px] text-slate-400">Demo estimate (INR)</span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-sand-200 shadow-soft">
          <p className="text-xs font-medium text-slate-500">Your Total Budget</p>
          <p className="font-display text-2xl font-bold text-navy-900 mt-1">
            {formatINR(trip.budget)}
          </p>
          <span className="text-[11px] text-slate-400">{trip.travellers} traveller(s)</span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-sand-200 shadow-soft">
          <p className="text-xs font-medium text-slate-500">
            {expenses.overBudget ? 'Over Budget By' : 'Remaining Budget'}
          </p>
          <p
            className={`font-display text-2xl font-bold mt-1 ${
              expenses.overBudget ? 'text-amber-700' : 'text-tealbrand-700'
            }`}
          >
            {expenses.overBudget
              ? formatINR(Math.abs(expenses.remaining || 0))
              : formatINR(expenses.remaining || 0)}
          </p>
          <span className="text-[11px] text-slate-400">
            {expenses.overBudget ? 'Action recommended' : 'Comfort buffer available'}
          </span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-sand-200 shadow-soft">
          <p className="text-xs font-medium text-slate-500">Budget Utilisation</p>
          <p className="font-display text-2xl font-bold text-navy-900 mt-1">
            {expenses.utilizationPercent || 0}%
          </p>
          <div className="h-2 rounded-full bg-sand-200 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  expenses.overBudget ? 'bg-terra-600' : 'bg-tealbrand-600'
                }`}
                style={{ width: `${Math.min(100, expenses.utilizationPercent || 0)}%` }}
              />
          </div>
        </div>
      </div>

      {/* Budget Alert & Rescue CTA */}
      <div
        className={`rounded-xl p-5 sm:p-6 border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          expenses.overBudget
            ? 'bg-terra-50 border-terra-100 text-navy-900'
            : 'bg-tealbrand-50 border-tealbrand-200 text-navy-900'
        }`}
      >
        <div className="flex items-start gap-3">
          {expenses.overBudget ? (
            <AlertTriangle className="h-5 w-5 text-terra-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-tealbrand-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h2 className="font-bold text-base">
              {expenses.overBudget
                ? `Budget Rescue Mode Recommended (+${formatINR(expenses.excessAmount)} over cap)`
                : 'Your trip is comfortably within budget'}
            </h2>
            <p className="text-sm opacity-85 mt-0.5">
              {expenses.overBudget
                ? `Highest cost drivers: ${(expenses.expensiveCategories || []).join(', ') || 'Accommodation, Transport'}. Let AI build a lower-cost alternative.`
                : 'Still want to stretch your savings further? You can run Budget Rescue Mode anytime.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={loadingRescue}
          onClick={handleBudgetRescue}
          className="inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shrink-0 transition"
        >
          {loadingRescue ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <TrendingDown className="h-4 w-4 text-tealbrand-200" />
          )}
          Run Budget Rescue Mode
        </button>
      </div>

      {/* Approval Proposal */}
      {proposal && (
        <ProposalCard
          proposal={proposal}
          onApprove={handleApprove}
          onDismiss={() => setProposal(null)}
          applying={applying}
        />
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-sand-200 shadow-soft p-5 sm:p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Expense Share (Donut)</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={98}
                  paddingAngle={3}
                >
                  {breakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(val)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
            {breakdown.map((b, idx) => (
              <div key={b.name} className="flex items-center gap-2 text-xs text-slate-600">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ background: COLORS[idx % COLORS.length] }}
                />
                <span className="truncate">{b.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sand-200 shadow-soft p-5 sm:p-6">
          <h3 className="text-base font-bold text-navy-900 mb-4">Category Breakdown (INR)</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E1DC" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5C5B55' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5C5B55' }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {breakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed table + savings recommendations */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-sand-200 shadow-soft overflow-hidden">
          <div className="px-6 py-4 border-b border-sand-200 flex items-center justify-between">
            <h3 className="font-bold text-navy-900">Itemised Estimates</h3>
            <span className="text-[11px] font-medium bg-sand-100 text-slate-600 px-2.5 py-1 rounded-full">
              Demo Estimates · INR
            </span>
          </div>
          <div className="divide-y divide-sand-200">
            {breakdown.map((row, idx) => (
              <div
                key={row.name}
                className="px-6 py-3.5 flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-2.5 font-medium text-navy-900">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: COLORS[idx % COLORS.length] }}
                  />
                  {row.name}
                </span>
                <div className="text-right">
                  <span className="font-bold text-navy-900">{formatINR(row.value)}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    ({expenses.total ? Math.round((row.value / expenses.total) * 100) : 0}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-sand-200 shadow-soft p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-tealbrand-600" />
            <h3 className="font-semibold text-navy-900">Cost-Saving Recommendations</h3>
          </div>
          {expenses.suggestions?.length > 0 ? (
            <div className="space-y-3">
              {expenses.suggestions.map((s, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-sand-50 border border-sand-200 p-3.5 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-navy-900">{s.title}</h4>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                      Save ~{formatINR(s.saving)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{s.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-tealbrand-50 border border-tealbrand-100 p-4 text-sm text-navy-900 flex items-start gap-2.5">
              <ShieldCheck className="h-5 w-5 text-tealbrand-600 shrink-0 mt-0.5" />
              <span>
                Your budget allocation looks balanced with an 8% emergency reserve built in.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
