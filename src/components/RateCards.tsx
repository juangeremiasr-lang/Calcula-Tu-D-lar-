import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { computePctChange, formatBs, formatPctChange } from '../services/dolarApi';
import type { RateKey, RatesMap } from '../types/currency';

interface RateCardsProps {
  rates: RatesMap;
  previousRates: RatesMap;
  activeRate: RateKey;
  onSelectRate: (key: RateKey) => void;
}

interface VariationTextProps {
  current: number;
  previous: number;
  isActive: boolean;
}

function VariationText({ current, previous, isActive }: VariationTextProps) {
  const pct = computePctChange(current, previous);
  const isUp = pct > 0.005;
  const isDown = pct < -0.005;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
        isUp
          ? 'text-emerald-700'
          : isDown
            ? 'text-rose-700'
            : isActive
              ? 'text-sky-800/80'
              : 'text-slate-500'
      }`}
    >
      {isUp ? (
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : isDown ? (
        <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{formatPctChange(pct)}</span>
    </span>
  );
}

export function RateCards({
  rates,
  previousRates,
  activeRate,
  onSelectRate,
}: RateCardsProps) {
  const isUsdtActive = activeRate === 'usdt';
  const isBcvActive = activeRate === 'bcv';
  const isEuroActive = activeRate === 'euro';

  return (
    <section aria-label="Tasas de cambio" className="space-y-3">
      {/* 2. Tarjeta superior de Tasa USDT */}
      <button
        type="button"
        onClick={() => onSelectRate('usdt')}
        aria-pressed={isUsdtActive}
        className={`flex min-h-[68px] w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          isUsdtActive
            ? 'border-sky-500 bg-sky-100/95 text-sky-950 shadow-xs'
            : 'border-slate-200 bg-slate-50/95 text-slate-900 shadow-xs hover:border-sky-300 hover:bg-white'
        }`}
      >
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`text-sm font-semibold ${
                isUsdtActive ? 'text-sky-900' : 'text-slate-700'
              }`}
            >
              Tasa USDT
            </span>
            {isUsdtActive && (
              <span className="text-xs font-semibold text-sky-700">· Activa</span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Referencia paralelo / USDT</p>
        </div>

        <div className="text-right">
          <div
            className={`font-mono-num text-xl font-bold tracking-tight ${
              isUsdtActive ? 'text-sky-950' : 'text-slate-900'
            }`}
          >
            {formatBs(rates.usdt)} <span className="text-sm font-semibold">Bs.</span>
          </div>
          <div className="mt-0.5 flex justify-end">
            <VariationText
              current={rates.usdt}
              previous={previousRates.usdt}
              isActive={isUsdtActive}
            />
          </div>
        </div>
      </button>

      {/* 3. Dos tarjetas lado a lado: Tasa BCV y Tasa Euro */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectRate('bcv')}
          aria-pressed={isBcvActive}
          className={`flex min-h-[96px] flex-col justify-between rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
            isBcvActive
              ? 'border-sky-500 bg-sky-100 text-sky-950 shadow-xs'
              : 'border-slate-200 bg-slate-50/95 text-slate-900 shadow-xs hover:border-sky-300 hover:bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-sm font-semibold ${
                isBcvActive ? 'text-sky-900' : 'text-slate-700'
              }`}
            >
              Tasa BCV
            </span>
            {isBcvActive && (
              <span className="text-xs font-semibold text-sky-700">Activa</span>
            )}
          </div>

          <div className="mt-2">
            <div
              className={`font-mono-num text-lg font-bold tracking-tight sm:text-xl ${
                isBcvActive ? 'text-sky-950' : 'text-slate-900'
              }`}
            >
              {formatBs(rates.bcv)} <span className="text-xs font-semibold">Bs.</span>
            </div>
            <div className="mt-1">
              <VariationText
                current={rates.bcv}
                previous={previousRates.bcv}
                isActive={isBcvActive}
              />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectRate('euro')}
          aria-pressed={isEuroActive}
          className={`flex min-h-[96px] flex-col justify-between rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
            isEuroActive
              ? 'border-sky-500 bg-sky-100 text-sky-950 shadow-xs'
              : 'border-slate-200 bg-slate-50/95 text-slate-900 shadow-xs hover:border-sky-300 hover:bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-sm font-semibold ${
                isEuroActive ? 'text-sky-900' : 'text-slate-700'
              }`}
            >
              Tasa Euro
            </span>
            {isEuroActive && (
              <span className="text-xs font-semibold text-sky-700">Activa</span>
            )}
          </div>

          <div className="mt-2">
            <div
              className={`font-mono-num text-lg font-bold tracking-tight sm:text-xl ${
                isEuroActive ? 'text-sky-950' : 'text-slate-900'
              }`}
            >
              {formatBs(rates.euro)} <span className="text-xs font-semibold">Bs.</span>
            </div>
            <div className="mt-1">
              <VariationText
                current={rates.euro}
                previous={previousRates.euro}
                isActive={isEuroActive}
              />
            </div>
          </div>
        </button>
      </div>
    </section>
  );
}
