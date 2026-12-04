import { ArrowRight, Info, TrendingDown, TrendingUp, X } from 'lucide-react';
import { formatBs, formatPctChange, formatTimestamp } from '../services/dolarApi';
import type { RateAlert } from '../types/currency';

interface RateAlertBannerProps {
  alert: RateAlert | null;
  onDismiss: () => void;
}

export function RateAlertBanner({ alert, onDismiss }: RateAlertBannerProps) {
  if (!alert) return null;
  if (alert.changes.length === 0 && !alert.skippedLowerMessage) return null;

  const isRise = alert.hasRise;
  const hasOnlySkipped = alert.changes.length === 0 && Boolean(alert.skippedLowerMessage);

  return (
    <section
      role="status"
      aria-live="polite"
      className={`rounded-2xl border p-4 shadow-xs ${
        isRise
          ? 'border-sky-300 bg-sky-50 text-sky-950'
          : hasOnlySkipped
            ? 'border-slate-300 bg-slate-50 text-slate-900'
            : 'border-amber-300 bg-amber-50 text-amber-950'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              isRise
                ? 'bg-sky-200/80 text-sky-800'
                : hasOnlySkipped
                  ? 'bg-slate-200 text-slate-700'
                  : 'bg-amber-200/80 text-amber-800'
            }`}
            aria-hidden="true"
          >
            {isRise ? (
              <TrendingUp className="h-4 w-4" />
            ) : hasOnlySkipped ? (
              <Info className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold">
              {isRise
                ? 'Subida del dólar detectada'
                : hasOnlySkipped
                  ? 'Protección de tasa activa'
                  : 'Cambio de tasa detectado'}
            </h3>
            <p className="text-xs opacity-80">
              {alert.source} · {formatTimestamp(alert.timestamp)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso"
          className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-black/5 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {alert.changes.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-black/8 pt-2.5">
          {alert.changes.map((change) => (
            <li
              key={change.key}
              className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
            >
              <span className="font-semibold">{change.label}</span>
              <span className="font-mono-num inline-flex flex-wrap items-center gap-1.5 font-medium">
                <span className="opacity-75">{formatBs(change.previousRate)} Bs.</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                <span className="font-bold">{formatBs(change.newRate)} Bs.</span>
                <span
                  className={`font-semibold ${
                    change.direction === 'up' ? 'text-sky-800' : 'text-rose-700'
                  }`}
                >
                  ({formatPctChange(change.pctChange)})
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {alert.skippedLowerMessage && (
        <p className="mt-2.5 text-xs font-medium opacity-90">{alert.skippedLowerMessage}</p>
      )}
    </section>
  );
}
