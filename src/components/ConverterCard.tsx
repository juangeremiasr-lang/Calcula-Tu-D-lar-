import { useState } from 'react';
import { Check, Copy, RefreshCw, SlidersHorizontal } from 'lucide-react';
import {
  RATE_LABELS,
  formatBs,
  formatTimestamp,
  parsePositiveInput,
} from '../services/dolarApi';
import type { RateKey } from '../types/currency';

interface ConverterCardProps {
  activeRateKey: RateKey;
  activeRateValue: number;
  usdInput: string;
  bsInput: string;
  onUsdChange: (val: string) => void;
  onBsChange: (val: string) => void;
  onQuickAmount: (amount: number) => void;
  onOpenRatesModal: () => void;
  onRefresh: () => void;
  lastUpdated: string | null;
  isRefreshing: boolean;
  syncError: string | null;
}

const QUICK_AMOUNTS = [1, 5, 10, 20, 50];

export function ConverterCard({
  activeRateKey,
  activeRateValue,
  usdInput,
  bsInput,
  onUsdChange,
  onBsChange,
  onQuickAmount,
  onOpenRatesModal,
  onRefresh,
  lastUpdated,
  isRefreshing,
  syncError,
}: ConverterCardProps) {
  const [copiedField, setCopiedField] = useState<'usd' | 'bs' | null>(null);

  const isEuro = activeRateKey === 'euro';
  const currencySymbol = isEuro ? '€' : '$';
  const foreignLabel = isEuro ? 'Euros (€)' : 'Dólares ($)';
  const currentUsdNumeric = parsePositiveInput(usdInput);

  async function handleCopy(field: 'usd' | 'bs', rawValue: string) {
    const parsed = parsePositiveInput(rawValue);
    const textToCopy = parsed !== null ? parsed.toFixed(2).replace('.', ',') : rawValue.trim();
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1500);
    } catch {
      // Fallback copy if clipboard permission is restricted
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedField(field);
        window.setTimeout(() => {
          setCopiedField((prev) => (prev === field ? null : prev));
        }, 1500);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  return (
    <section
      aria-label="Conversor de divisas"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      {/* Top row with label + lateral Tasas button */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">Conversor</h2>
          <p className="text-xs text-slate-500">
            1 {isEuro ? 'EUR' : 'USD'} ={' '}
            <span className="font-mono-num font-semibold text-sky-700">
              {formatBs(activeRateValue)} Bs.
            </span>{' '}
            · {RATE_LABELS[activeRateKey]}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRatesModal}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-sky-800 transition-colors hover:border-sky-300 hover:bg-sky-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Tasas</span>
        </button>
      </div>

      {/* Input fields */}
      <div className="mt-4 space-y-3">
        {/* Foreign currency field */}
        <div>
          <label
            htmlFor="input-foreign"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            {foreignLabel}
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 transition-colors focus-within:border-sky-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-200">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-base font-bold text-sky-800"
              aria-hidden="true"
            >
              {currencySymbol}
            </span>
            <input
              id="input-foreign"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={usdInput}
              onChange={(e) => onUsdChange(e.target.value)}
              className="font-mono-num min-w-0 flex-1 bg-transparent px-1 py-2 text-xl font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleCopy('usd', usdInput)}
              disabled={!usdInput.trim()}
              aria-label={`Copiar monto en ${foreignLabel}`}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-800 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              {copiedField === 'usd' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bolivares field */}
        <div>
          <label
            htmlFor="input-bolivares"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Bolívares (Bs)
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 transition-colors focus-within:border-sky-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-200">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-sm font-bold text-slate-700"
              aria-hidden="true"
            >
              Bs
            </span>
            <input
              id="input-bolivares"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={bsInput}
              onChange={(e) => onBsChange(e.target.value)}
              className="font-mono-num min-w-0 flex-1 bg-transparent px-1 py-2 text-xl font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleCopy('bs', bsInput)}
              disabled={!bsInput.trim()}
              aria-label="Copiar monto en Bolívares"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-800 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              {copiedField === 'bs' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 5. Fila de montos rápidos */}
      <div className="mt-4">
        <span className="mb-2 block text-xs font-medium text-slate-500">
          Montos rápidos
        </span>
        <div className="grid grid-cols-5 gap-2">
          {QUICK_AMOUNTS.map((amount) => {
            const isSelected = currentUsdNumeric !== null && Math.abs(currentUsdNumeric - amount) < 0.001;
            return (
              <button
                key={amount}
                type="button"
                onClick={() => onQuickAmount(amount)}
                className={`font-mono-num min-h-[44px] rounded-xl border text-sm font-semibold whitespace-nowrap transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isSelected
                    ? 'border-sky-500 bg-sky-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900'
                }`}
              >
                {currencySymbol}
                {amount}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Línea de última actualización con botón Actualizar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        <div className="min-w-0 flex-1 text-xs text-slate-600">
          <span>
            Última actualización:{' '}
            <strong className="font-semibold text-slate-800">
              {formatTimestamp(lastUpdated)}
            </strong>
          </span>
          {syncError && (
            <p className="mt-0.5 font-medium text-amber-700">{syncError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-sky-700 disabled:cursor-wait disabled:opacity-75 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
        </button>
      </div>
    </section>
  );
}
