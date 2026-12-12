import { useCallback, useEffect, useRef, useState } from 'react';
import { ConverterCard } from './components/ConverterCard';
import { Header } from './components/Header';
import { MarketSummary } from './components/MarketSummary';
import { QuickReferenceTable } from './components/QuickReferenceTable';
import { RateAlertBanner } from './components/RateAlertBanner';
import { RateCards } from './components/RateCards';
import { RatesModal } from './components/RatesModal';
import {
  RATE_LABELS,
  computePctChange,
  fetchDolarApiRates,
  formatPlainDecimal,
  loadStoredState,
  parsePositiveInput,
  sanitizeDecimalInput,
  saveStoredState,
} from './services/dolarApi';
import type {
  PersistedAppState,
  RateAlert,
  RateChangeItem,
  RateKey,
  RatesMap,
  UpdateHistoryEntry,
} from './types/currency';

function buildChanges(prev: RatesMap, next: RatesMap): RateChangeItem[] {
  const keys: RateKey[] = ['bcv', 'usdt', 'euro'];
  const changes: RateChangeItem[] = [];

  for (const key of keys) {
    const previousRate = prev[key];
    const newRate = next[key];
    if (Math.abs(newRate - previousRate) >= 0.01) {
      const pctChange = computePctChange(newRate, previousRate);
      changes.push({
        key,
        label: RATE_LABELS[key],
        previousRate,
        newRate,
        pctChange,
        direction: newRate > previousRate ? 'up' : 'down',
      });
    }
  }
  return changes;
}

export default function App() {
  const [appState, setAppState] = useState<PersistedAppState>(() => loadStoredState());
  const [usdInput, setUsdInput] = useState<string>('1');
  const [bsInput, setBsInput] = useState<string>(() =>
    formatPlainDecimal(loadStoredState().rates[loadStoredState().activeRate]),
  );
  const [lastEdited, setLastEdited] = useState<'usd' | 'bs'>('usd');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const hasInitialSynced = useRef(false);

  // Sync converter fields whenever rates or activeRate change
  const syncInputsForRate = useCallback(
    (rateValue: number, edited: 'usd' | 'bs', currentUsd: string, currentBs: string) => {
      if (rateValue <= 0) return;
      if (edited === 'usd') {
        const parsedUsd = parsePositiveInput(currentUsd);
        if (parsedUsd === null) {
          setBsInput('');
        } else {
          setBsInput(formatPlainDecimal(parsedUsd * rateValue));
        }
      } else {
        const parsedBs = parsePositiveInput(currentBs);
        if (parsedBs === null) {
          setUsdInput('');
        } else {
          setUsdInput(formatPlainDecimal(parsedBs / rateValue));
        }
      }
    },
    [],
  );

  const applyRatesUpdate = useCallback(
    (
      nextRates: RatesMap,
      nextOnlyOnRise: boolean,
      source: 'DolarAPI' | 'Manual',
      skippedLowerMessage?: string,
      isSilentInitialLoad = false,
    ) => {
      const nowIso = new Date().toISOString();

      setAppState((prev) => {
        const changes = buildChanges(prev.rates, nextRates);
        const hasAnyChange = changes.length > 0;
        const hasRise = changes.some((c) => c.direction === 'up');

        // Keep previousRates as the prior saved snapshot whenever rates actually change
        const nextPreviousRates = hasAnyChange ? { ...prev.rates } : prev.previousRates;

        let nextAlert: RateAlert | null = prev.lastAlert;
        if (hasAnyChange || skippedLowerMessage) {
          // On the very first fetch ever (when lastUpdated was null and no manual history),
          // only show alert if rates genuinely changed from initial sync or if user manually triggered
          if (!isSilentInitialLoad || hasRise || hasAnyChange) {
            nextAlert = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: nowIso,
              source,
              hasRise,
              changes,
              skippedLowerMessage,
            };
          }
        }

        let nextHistory = prev.history;
        if (hasAnyChange || source === 'Manual' || prev.history.length === 0) {
          const entry: UpdateHistoryEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            timestamp: nowIso,
            source,
            rates: { ...nextRates },
            note: skippedLowerMessage
              ? 'Protección activa: solo subidas'
              : hasRise
                ? 'Subida registrada'
                : undefined,
          };
          nextHistory = [entry, ...prev.history].slice(0, 12);
        }

        const updated: PersistedAppState = {
          ...prev,
          rates: nextRates,
          previousRates: nextPreviousRates,
          lastUpdated: nowIso,
          onlyAutoUpdateOnRise: nextOnlyOnRise,
          history: nextHistory,
          lastAlert: nextAlert,
        };

        saveStoredState(updated);
        return updated;
      });
    },
    [],
  );

  const handleRefreshFromApi = useCallback(
    async (isInitialAuto = false) => {
      setIsRefreshing(true);
      setSyncError(null);

      try {
        const fetched = await fetchDolarApiRates();

        setAppState((prev) => {
          const current = prev.rates;
          const candidateBcv = fetched.rates.bcv ?? current.bcv;
          const candidateUsdt = fetched.rates.usdt ?? current.usdt;
          const candidateEuro = fetched.rates.euro ?? current.euro;

          const riseOnly = prev.onlyAutoUpdateOnRise;
          const nextBcv = riseOnly && candidateBcv <= current.bcv ? current.bcv : candidateBcv;
          const nextUsdt =
            riseOnly && candidateUsdt <= current.usdt ? current.usdt : candidateUsdt;
          const nextEuro =
            riseOnly && candidateEuro <= current.euro ? current.euro : candidateEuro;

          const nextRates: RatesMap = {
            bcv: nextBcv,
            usdt: nextUsdt,
            euro: nextEuro,
          };

          const anySkippedLower =
            riseOnly &&
            (candidateBcv < current.bcv ||
              candidateUsdt < current.usdt ||
              candidateEuro < current.euro);

          const skippedMsg = anySkippedLower
            ? 'Se mantuvieron tasas actuales porque la consulta de DolarAPI fue menor o igual.'
            : undefined;

          const nowIso = fetched.apiTimestamp;
          const changes = buildChanges(current, nextRates);
          const hasAnyChange = changes.length > 0;
          const hasRise = changes.some((c) => c.direction === 'up');

          const nextPreviousRates =
            isInitialAuto && prev.lastUpdated === null
              ? { ...nextRates }
              : hasAnyChange
                ? { ...current }
                : prev.previousRates;

          let nextAlert = prev.lastAlert;
          if ((hasAnyChange || skippedMsg) && (!isInitialAuto || prev.lastUpdated !== null)) {
            nextAlert = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: nowIso,
              source: 'DolarAPI',
              hasRise,
              changes,
              skippedLowerMessage: skippedMsg,
            };
          }

          let nextHistory = prev.history;
          if (hasAnyChange || prev.history.length === 0) {
            const entry: UpdateHistoryEntry = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: nowIso,
              source: 'DolarAPI',
              rates: { ...nextRates },
              note: skippedMsg
                ? 'Protección activa: solo subidas'
                : hasRise
                  ? 'Subida detectada'
                  : 'Sincronización inicial',
            };
            nextHistory = [entry, ...prev.history].slice(0, 12);
          }

          const updated: PersistedAppState = {
            ...prev,
            rates: nextRates,
            previousRates: nextPreviousRates,
            lastUpdated: nowIso,
            history: nextHistory,
            lastAlert: nextAlert,
          };

          saveStoredState(updated);
          return updated;
        });
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Sin conexión: mostrando tasas guardadas localmente.',
        );
      } finally {
        setIsRefreshing(false);
      }
    },
    [],
  );

  // Automatic fetch from DolarAPI on mount
  useEffect(() => {
    if (!hasInitialSynced.current) {
      hasInitialSynced.current = true;
      void handleRefreshFromApi(true);
    }
  }, [handleRefreshFromApi]);

  // Keep opposite converter input synced whenever active rate value changes
  const activeRateValue = appState.rates[appState.activeRate];
  useEffect(() => {
    syncInputsForRate(activeRateValue, lastEdited, usdInput, bsInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRateValue, appState.activeRate]);

  function handleSelectRate(key: RateKey) {
    setAppState((prev) => {
      const updated = { ...prev, activeRate: key };
      saveStoredState(updated);
      return updated;
    });
  }

  function handleUsdChange(raw: string) {
    const sanitized = sanitizeDecimalInput(raw);
    setLastEdited('usd');
    setUsdInput(sanitized);

    const parsed = parsePositiveInput(sanitized);
    if (parsed === null) {
      setBsInput('');
    } else {
      setBsInput(formatPlainDecimal(parsed * activeRateValue));
    }
  }

  function handleBsChange(raw: string) {
    const sanitized = sanitizeDecimalInput(raw);
    setLastEdited('bs');
    setBsInput(sanitized);

    const parsed = parsePositiveInput(sanitized);
    if (parsed === null || activeRateValue <= 0) {
      setUsdInput('');
    } else {
      setUsdInput(formatPlainDecimal(parsed / activeRateValue));
    }
  }

  function handleQuickAmount(amount: number) {
    if (amount <= 0) return;
    setLastEdited('usd');
    setUsdInput(String(amount));
    setBsInput(formatPlainDecimal(amount * activeRateValue));
  }

  function handleQuickReferenceSelect(amount: number) {
    if (amount <= 0) return;
    setLastEdited('usd');
    setUsdInput(String(amount));
    if (appState.activeRate !== 'bcv') {
      handleSelectRate('bcv');
    }
    setBsInput(formatPlainDecimal(amount * appState.rates.bcv));
  }

  function handleDismissAlert() {
    setAppState((prev) => {
      const updated = { ...prev, lastAlert: null };
      saveStoredState(updated);
      return updated;
    });
  }

  return (
    <div className="min-h-screen bg-\ px-3.5 py-4 text-slate-900 dark:bg-\ dark:text-\ sm:px-6 sm:py-6">
      <main className="mx-auto w-full max-w-lg lg:grid lg:max-w-5xl lg:grid-cols-12 lg:items-start lg:gap-5">
        {/* Columna principal (flujo móvil exacto del 1 al 7) */}
        <div className="space-y-3.5 lg:col-span-7">
          <Header
            activeRate={appState.activeRate}
            rates={appState.rates}
            previousRates={appState.previousRates}
          />

          <RateCards
            rates={appState.rates}
            previousRates={appState.previousRates}
            activeRate={appState.activeRate}
            onSelectRate={handleSelectRate}
          />

          <ConverterCard
            activeRateKey={appState.activeRate}
            activeRateValue={activeRateValue}
            usdInput={usdInput}
            bsInput={bsInput}
            onUsdChange={handleUsdChange}
            onBsChange={handleBsChange}
            onQuickAmount={handleQuickAmount}
            onOpenRatesModal={() => setIsModalOpen(true)}
            onRefresh={() => void handleRefreshFromApi(false)}
            lastUpdated={appState.lastUpdated}
            isRefreshing={isRefreshing}
            syncError={syncError}
          />

          <RateAlertBanner
            alert={appState.lastAlert}
            onDismiss={handleDismissAlert}
          />
        </div>

        {/* Columna secundaria en desktop / continuación inferior en móvil (8 y 9) */}
        <div className="mt-3.5 space-y-3.5 lg:col-span-5 lg:mt-0">
          <QuickReferenceTable
            bcvRate={appState.rates.bcv}
            onSelectAmount={handleQuickReferenceSelect}
          />

          <MarketSummary rates={appState.rates} />
        </div>
      </main>

      {/* 10. Modal / panel Detalles y edición de tasas */}
      <RatesModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        rates={appState.rates}
        onlyAutoUpdateOnRise={appState.onlyAutoUpdateOnRise}
        history={appState.history}
        onSaveRates={(nextRates, nextOnlyOnRise, source, skippedMsg) =>
          applyRatesUpdate(nextRates, nextOnlyOnRise, source, skippedMsg, false)
        }
      />
    </div>
  );
}
