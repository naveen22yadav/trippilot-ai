import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const styles = {
  success: 'bg-navy-900 text-white border-tealbrand-500/50',
  error: 'bg-red-700 text-white border-red-400/50',
  info: 'bg-navy-900 text-white border-navy-700',
};

export function ToastContainer() {
  const { toasts, dismiss } = useToast();
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((t) => {
        const Icon =
          t.variant === 'success' ? CheckCircle2 : t.variant === 'error' ? AlertCircle : Info;
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-elevated animate-fade-up ${
              styles[t.variant] || styles.info
            }`}
          >
            <Icon className="h-4.5 w-4.5 mt-0.5 shrink-0 text-tealbrand-200" />
            <p className="text-sm leading-snug flex-1">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-300 hover:text-white transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
