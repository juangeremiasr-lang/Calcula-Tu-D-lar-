import { formatBs } from '../services/dolarApi';
import type { RatesMap } from '../types/currency';

interface MarketSummaryProps {
  rates: RatesMap;
}

export function MarketSummary({ rates }: MarketSummaryProps) {
  const diffBs = rates.usdt - rates.bcv;
  const gapPct = rates.bcv > 0 ? (diffBs / rates.bcv) * 100 : 0;
  const gapSign = gapPct > 0 ? '+' : '';

  return (
    <section
      aria-labelledby="market-summary-heading"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <h2
        id="market-summary-heading"
        className="font-display text-base font-bold text-slate-900"
      >
        Resumen del mercado
      </h2>

      <dl className="mt-3 divide-y divide-slate-100 text-sm">
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="font-medium text-slate-600">Brecha USDT vs BCV</dt>
          <dd className="font-mono-num text-right font-bold text-slate-900">
            <span className={gapPct >= 0 ? 'text-sky-700' : 'text-rose-700'}>
              {gapSign}
              {gapPct.toFixed(2).replace('.', ',')}%
            </span>
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              ({diffBs >= 0 ? '+' : ''}
              {formatBs(diffBs)} Bs.)
            </span>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="font-medium text-slate-600">Fuente automática</dt>
          <dd className="font-mono-num font-semibold text-slate-800">
            ve.dolarapi.com
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="font-medium text-slate-600">Modo sin conexión</dt>
          <dd className="font-semibold text-emerald-700">Guardado local activo</dd>
        </div>
      </dl>
    </section>
  );
}
