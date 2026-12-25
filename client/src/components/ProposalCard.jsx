import { ArrowRight, CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import { formatINR } from '../utils/format';

export function ProposalCard({ proposal, onApprove, onDismiss, applying = false, compact = false }) {
  if (!proposal) return null;
  const delta = Number(proposal.budgetDelta) || 0;

  return (
    <div className="rounded-xl border border-tealbrand-200 bg-tealbrand-50/70 p-4 sm:p-5 space-y-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="h-8 w-8 rounded-md bg-navy-900 text-white flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-tealbrand-700">
              Proposed Change · Awaiting Approval
            </p>
            <h4 className="font-bold text-navy-900 text-base mt-0.5">{proposal.title}</h4>
            <p className="text-sm text-slate-600 mt-1">{proposal.summary}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss proposal"
            className="text-slate-400 hover:text-navy-900 p-1 rounded-lg hover:bg-white/70 transition"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Budget impact summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 bg-white rounded-xl p-3 border border-tealbrand-100">
        <div>
          <span className="text-[11px] uppercase tracking-wide text-slate-500">Current Est.</span>
          <p className="text-sm sm:text-base font-bold text-navy-900">{formatINR(proposal.currentTotal)}</p>
        </div>
        <div>
          <span className="text-[11px] uppercase tracking-wide text-slate-500">Proposed Est.</span>
          <p className="text-sm sm:text-base font-bold text-tealbrand-700">{formatINR(proposal.proposedTotal)}</p>
        </div>
        <div>
          <span className="text-[11px] uppercase tracking-wide text-slate-500">Impact</span>
          <p
            className={`text-sm sm:text-base font-bold ${
              delta <= 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {delta > 0 ? `+${formatINR(delta)}` : formatINR(delta)}
          </p>
        </div>
      </div>

      {/* Diff list */}
      {proposal.changes?.length > 0 && (
        <div className={`space-y-2 ${compact ? 'max-h-52 overflow-y-auto pr-1' : ''}`}>
          {proposal.changes.map((c, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl p-3 border border-sand-200 text-xs sm:text-sm space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-navy-900">
                  {c.day !== 'All' && c.day !== 'Trip' ? `Day ${c.day} · ` : ''}
                  {c.slot}
                </span>
                {c.costDelta !== 0 && (
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
                      c.costDelta < 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {c.costDelta > 0 ? `+${formatINR(c.costDelta)}` : formatINR(c.costDelta)}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-slate-600">
                <span className="line-through text-slate-400">{c.before}</span>
                <ArrowRight className="h-3.5 w-3.5 text-tealbrand-600 shrink-0" />
                <span className="font-medium text-navy-900">{c.after}</span>
              </div>
              {c.reason && <p className="text-xs text-slate-500">{c.reason}</p>}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-sand-200 rounded-xl hover:bg-sand-100 transition"
          >
            Keep Current Plan
          </button>
        )}
        <button
          type="button"
          disabled={applying}
          onClick={() => onApprove(proposal)}
          className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-tealbrand-600 hover:bg-tealbrand-700 disabled:opacity-60 rounded-xl shadow-sm transition"
        >
          {applying ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Applying...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Approve &amp; Apply Changes
            </>
          )}
        </button>
      </div>
    </div>
  );
}
