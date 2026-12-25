import { Compass } from 'lucide-react';

export function Logo({ light = false, size = 'md' }) {
  const boxSize = size === 'sm' ? 'h-7 w-7 rounded-md' : 'h-8 w-8 rounded-md';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5';
  const textSize = size === 'sm' ? 'text-base' : 'text-[17px]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxSize} inline-flex items-center justify-center ${
          light
            ? 'bg-white text-navy-900'
            : 'bg-navy-900 text-white'
        }`}
      >
        <Compass className={iconSize} strokeWidth={1.9} />
      </span>
      <span
        className={`font-semibold tracking-tight ${textSize} ${
          light ? 'text-white' : 'text-navy-900'
        }`}
      >
        TripPilot{' '}
        <span
          className={`font-normal text-[11px] uppercase tracking-[0.12em] align-middle ml-0.5 px-1.5 py-0.5 rounded border ${
            light
              ? 'text-navy-200 border-navy-700'
              : 'text-navy-500 border-sand-200 bg-sand-100'
          }`}
        >
          AI
        </span>
      </span>
    </span>
  );
}
