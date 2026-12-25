import { useAuth } from '../context/AuthContext';

export function DemoBanner() {
  const { capabilities } = useAuth();
  if (!capabilities?.demoMode) return null;

  const notes = [];
  if (capabilities.database !== 'mongodb') notes.push('local storage');
  if (!capabilities.aiLive) notes.push('simulated planner');
  if (!capabilities.weatherLive) notes.push('seasonal weather');

  return (
    <div className="bg-sand-100 text-navy-700 text-xs border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-tealbrand-600 shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-navy-900 font-semibold">Demo environment</strong> — prices and
            forecasts are estimates ({notes.join(', ')}). Configure{' '}
            <code className="text-navy-900 bg-white border border-sand-200 px-1.5 py-0.5 rounded text-[11px]">
              server/.env
            </code>{' '}
            for live APIs.
          </span>
        </div>
        <span className="hidden sm:inline text-navy-500 tracking-wide uppercase text-[10px] font-medium">
          Estimates clearly labelled
        </span>
      </div>
    </div>
  );
}
