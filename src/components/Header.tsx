import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import {
  RATE_LABELS,
  computePctChange,
  formatBs,
  formatPctChange,
} from '../services/dolarApi';
import type { RateKey, RatesMap } from '../types/currency';

interface HeaderProps {
  activeRate: RateKey;
  rates: RatesMap;
  previousRates: RatesMap;
}

export function Header({ activeRate, rates, previousRates }: HeaderProps) {
  const currentValue = rates[activeRate];
  const prevValue = previousRates[activeRate];
  const pct = computePctChange(currentValue, prevValue);
  const hasRise = pct > 0.005;
  const hasDrop = pct < -0.005;

  return (
    <header className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3.5 shadow-xs">
      {/* Circular tricolor logo with $ */}
      <div
        className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white shadow-sm ring-1 ring-slate-300/80"
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="h-full w-full">
          <rect x="0" y="0" width="48" height="16" fill="#FACC15" />
          <rect x="0" y="16" width="48" height="16" fill="#1D4ED8" />
          <rect x="0" y="32" width="48" height="16" fill="#DC2626" />
          <circle cx="24" cy="24" r="14" fill="rgba(15, 23, 42, 0.28)" />
        </svg>
        <span className="font-display absolute text-xl font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
          $
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
          CajaVe — Calculadora Cambiaria
        </h1>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 sm:text-sm">
          <span className="truncate font-medium text-slate-700">
            Tasa activa: <strong className="font-semibold text-sky-700">{RATE_LABELS[activeRate]}</strong>
            <span aria-hidden="true"> · </span>
            <span className="font-mono-num font-semibold text-slate-900">
              {formatBs(currentValue)} Bs.
            </span>
          </span>

          <span
            className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${
              hasRise
                ? 'text-emerald-700'
                : hasDrop
                  ? 'text-rose-700'
                  : 'text-slate-500'
            }`}
            aria-label={
              hasRise
                ? `Subió ${formatPctChange(pct)}`
                : hasDrop
                  ? `Bajó ${formatPctChange(pct)}`
                  : 'Sin variación'
            }
          >
            {hasRise ? (
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : hasDrop ? (
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>
              {hasRise ? 'Subió' : hasDrop ? 'Bajó' : 'Estable'} {formatPctChange(pct)}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
