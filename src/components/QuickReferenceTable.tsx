import { formatBs } from '../services/dolarApi';

interface QuickReferenceTableProps {
  bcvRate: number;
  onSelectAmount: (amount: number) => void;
}

const REFERENCE_AMOUNTS = [1, 5, 10, 20, 50, 100];

export function QuickReferenceTable({
  bcvRate,
  onSelectAmount,
}: QuickReferenceTableProps) {
  return (
    <section
      aria-labelledby="quick-ref-heading"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="quick-ref-heading"
          className="font-display text-base font-bold text-slate-900"
        >
          Referencia rápida (BCV)
        </h2>
        <span className="font-mono-num text-xs font-medium text-sky-700">
          1 $ = {formatBs(bcvRate)} Bs.
        </span>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/80">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th scope="col" className="px-3.5 py-2.5">
                Dólares ($)
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right">
                Equivalente en Bolívares
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {REFERENCE_AMOUNTS.map((usd) => (
              <tr
                key={usd}
                onClick={() => onSelectAmount(usd)}
                className="cursor-pointer transition-colors hover:bg-sky-50/70"
              >
                <td className="font-mono-num px-3.5 py-2.5 font-semibold text-slate-900">
                  ${usd}
                </td>
                <td className="font-mono-num px-3.5 py-2.5 text-right font-semibold text-sky-800">
                  {formatBs(usd * bcvRate)} Bs.
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
