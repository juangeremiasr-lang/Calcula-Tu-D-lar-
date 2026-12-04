import { useEffect, useState } from 'react';
import { RefreshCw, Save, X } from 'lucide-react';
import {
  fetchDolarApiRates,
  formatBs,
  formatPlainDecimal,
  formatTimestamp,
  parseStrictPositiveRate,
  sanitizeDecimalInput,
} from '../services/dolarApi';
import type { RatesMap, UpdateHistoryEntry } from '../types/currency';

interface RatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  rates: RatesMap;
  onlyAutoUpdateOnRise: boolean;
  history: UpdateHistoryEntry[];
  onSaveRates: (
    nextRates: RatesMap,
    nextOnlyOnRise: boolean,
    source: 'DolarAPI' | 'Manual',
    skippedLowerMessage?: string,
  ) => void;
}

export function RatesModal({
  isOpen,
  onClose,
  rates,
  onlyAutoUpdateOnRise,
  history,
  onSaveRates,
}: RatesModalProps) {
  const [bcvInput, setBcvInput] = useState('');
  const [usdtInput, setUsdtInput] = useState('');
  const [euroInput, setEuroInput] = useState('');
  const [riseOnly, setRiseOnly] = useState(onlyAutoUpdateOnRise);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBcvInput(formatPlainDecimal(rates.bcv));
      setUsdtInput(formatPlainDecimal(rates.usdt));
      setEuroInput(formatPlainDecimal(rates.euro));
      setRiseOnly(onlyAutoUpdateOnRise);
      setErrorMsg(null);
      setSyncNotice(null);
    }
  }, [isOpen, rates, onlyAutoUpdateOnRise]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSyncInsideModal() {
    setIsSyncing(true);
    setErrorMsg(null);
    setSyncNotice(null);

    try {
      const fetched = await fetchDolarApiRates();
      const nextBcv = fetched.rates.bcv ?? rates.bcv;
      const nextUsdt = fetched.rates.usdt ?? rates.usdt;
      const nextEuro = fetched.rates.euro ?? rates.euro;

      const resolvedBcv = riseOnly && nextBcv <= rates.bcv ? rates.bcv : nextBcv;
      const resolvedUsdt = riseOnly && nextUsdt <= rates.usdt ? rates.usdt : nextUsdt;
      const resolvedEuro = riseOnly && nextEuro <= rates.euro ? rates.euro : nextEuro;

      const anySkipped =
        riseOnly &&
        (nextBcv < rates.bcv || nextUsdt < rates.usdt || nextEuro < rates.euro);

      setBcvInput(formatPlainDecimal(resolvedBcv));
      setUsdtInput(formatPlainDecimal(resolvedUsdt));
      setEuroInput(formatPlainDecimal(resolvedEuro));

      const skippedMsg = anySkipped
        ? 'Se conservaron tasas actuales porque los valores consultados no superaron las tasas guardadas.'
        : undefined;

      onSaveRates(
        {
          bcv: resolvedBcv,
          usdt: resolvedUsdt,
          euro: resolvedEuro,
        },
        riseOnly,
        'DolarAPI',
        skippedMsg,
      );

      setSyncNotice(
        skippedMsg ?? 'Tasas sincronizadas correctamente desde ve.dolarapi.com.',
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo consultar DolarAPI en este momento.',
      );
    } finally {
      setIsSyncing(false);
    }
  }

  function handleSaveManual(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSyncNotice(null);

    const parsedBcv = parseStrictPositiveRate(bcvInput);
    const parsedUsdt = parseStrictPositiveRate(usdtInput);
    const parsedEuro = parseStrictPositiveRate(euroInput);

    if (parsedBcv === null || parsedUsdt === null || parsedEuro === null) {
      setErrorMsg(
        'Todas las tasas (BCV, USDT y Euro) deben ser números positivos mayores a 0.',
      );
      return;
    }

    onSaveRates(
      {
        bcv: Number(parsedBcv.toFixed(2)),
        usdt: Number(parsedUsdt.toFixed(2)),
        euro: Number(parsedEuro.toFixed(2)),
      },
      riseOnly,
      'Manual',
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rates-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-xl sm:max-w-lg sm:rounded-2xl">
        {/* Grab handle on mobile */}
        <div className="pt-3 sm:hidden" aria-hidden="true">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2
            id="rates-modal-title"
            className="font-display text-lg font-bold text-slate-900"
          >
            Detalles y edición de tasas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Sync DolarAPI button */}
          <div>
            <button
              type="button"
              onClick={handleSyncInsideModal}
              disabled={isSyncing}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-800 transition-colors hover:border-sky-300 hover:bg-sky-100 disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isSyncing ? 'Sincronizando DolarAPI...' : 'Sincronizar DolarAPI'}
              </span>
            </button>
            {syncNotice && (
              <p className="mt-2 text-xs font-medium text-sky-800">{syncNotice}</p>
            )}
          </div>

          {/* Manual rates form */}
          <form onSubmit={handleSaveManual} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="edit-bcv"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Tasa BCV (Bs)
                </label>
                <input
                  id="edit-bcv"
                  type="text"
                  inputMode="decimal"
                  value={bcvInput}
                  onChange={(e) => setBcvInput(sanitizeDecimalInput(e.target.value))}
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-usdt"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Tasa USDT (Bs)
                </label>
                <input
                  id="edit-usdt"
                  type="text"
                  inputMode="decimal"
                  value={usdtInput}
                  onChange={(e) => setUsdtInput(sanitizeDecimalInput(e.target.value))}
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-euro"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Tasa Euro (Bs)
                </label>
                <input
                  id="edit-euro"
                  type="text"
                  inputMode="decimal"
                  value={euroInput}
                  onChange={(e) => setEuroInput(sanitizeDecimalInput(e.target.value))}
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
                />
              </div>
            </div>

            {/* Toggle / Checkbox: Actualizar automáticamente solo cuando suba el dólar */}
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
              <span className="text-xs font-medium text-slate-800 sm:text-sm">
                Actualizar automáticamente solo cuando suba el dólar
              </span>
              <input
                type="checkbox"
                checked={riseOnly}
                onChange={(e) => setRiseOnly(e.target.checked)}
                className="h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-sky-600"
              />
            </label>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Guardar cambios</span>
            </button>
          </form>

          {/* Historial reciente de actualizaciones */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold tracking-wide text-slate-700">
              Historial reciente de actualizaciones
            </h3>

            {history.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Aún no hay actualizaciones registradas en este dispositivo.
              </p>
            ) : (
              <ul className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/60">
                {history.slice(0, 6).map((item) => (
                  <li key={item.id} className="px-3.5 py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">
                        {item.source === 'DolarAPI' ? 'Sincronización DolarAPI' : 'Edición manual'}
                      </span>
                      <span className="text-slate-500">
                        {formatTimestamp(item.timestamp)}
                      </span>
                    </div>
                    <div className="font-mono-num mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-700">
                      <span>BCV: {formatBs(item.rates.bcv)}</span>
                      <span aria-hidden="true">·</span>
                      <span>USDT: {formatBs(item.rates.usdt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Euro: {formatBs(item.rates.euro)}</span>
                    </div>
                    {item.note && (
                      <p className="mt-1 text-[11px] font-medium text-sky-700">
                        {item.note}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
