import type { PersistedAppState, RateKey, RatesMap } from '../types/currency';

const STORAGE_KEY = 'calcula_tu_dolar_state_v1';

export const DEFAULT_RATES: RatesMap = {
  bcv: 935.48,
  usdt: 1079.28,
  euro: 1012.07,
};

export const RATE_LABELS: Record<RateKey, string> = {
  bcv: 'Tasa BCV',
  usdt: 'Tasa USDT',
  euro: 'Tasa Euro',
};

interface DolarApiResponse {
  fuente?: string;
  nombre?: string;
  moneda?: string;
  promedio?: number;
  fechaActualizacion?: string;
}

export function isValidPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function sanitizeDecimalInput(raw: string): string {
  // Keep only digits, dots, and commas; normalize first decimal separator
  const cleaned = raw.replace(/[^0-9.,]/g, '');
  const firstSepIdx = cleaned.search(/[.,]/);
  if (firstSepIdx === -1) {
    return cleaned;
  }
  const integerPart = cleaned.slice(0, firstSepIdx);
  const decimalPart = cleaned.slice(firstSepIdx + 1).replace(/[.,]/g, '');
  const separator = cleaned[firstSepIdx];
  return `${integerPart}${separator}${decimalPart}`;
}

export function parsePositiveInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

export function parseStrictPositiveRate(raw: string): number | null {
  const parsed = parsePositiveInput(raw);
  if (parsed === null || parsed <= 0) {
    return null;
  }
  return parsed;
}

export function formatBs(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0,00';
  return new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatForeign(value: number): string {
  if (!Number.isFinite(value)) return '0,00';
  return new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPlainDecimal(value: number, decimals = 2): string {
  if (!Number.isFinite(value) || value < 0) return '';
  return value.toFixed(decimals).replace('.', ',');
}

export function computePctChange(current: number, previous: number): number {
  if (!isValidPositiveNumber(previous) || !isValidPositiveNumber(current)) {
    return 0;
  }
  return ((current - previous) / previous) * 100;
}

export function formatPctChange(pct: number): string {
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.005) {
    return '0,00%';
  }
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2).replace('.', ',')}%`;
}

export function formatTimestamp(isoString: string | null): string {
  if (!isoString) return 'Sin sincronizar';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';

  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeStr = new Intl.DateTimeFormat('es-VE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  if (isSameDay) {
    return `Hoy, ${timeStr}`;
  }

  const dateStr = new Intl.DateTimeFormat('es-VE', {
    day: '2-digit',
    month: 'short',
  }).format(date);

  return `${dateStr}, ${timeStr}`;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<DolarApiResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as DolarApiResponse;
    return data;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface FetchedDolarApiRates {
  rates: Partial<RatesMap>;
  fetchedCount: number;
  apiTimestamp: string;
}

export async function fetchDolarApiRates(): Promise<FetchedDolarApiRates> {
  const [bcvRes, paraleloRes, euroRes] = await Promise.allSettled([
    fetchJsonWithTimeout('https://ve.dolarapi.com/v1/dolares/oficial'),
    fetchJsonWithTimeout('https://ve.dolarapi.com/v1/dolares/paralelo'),
    fetchJsonWithTimeout('https://ve.dolarapi.com/v1/euros/oficial'),
  ]);

  const rates: Partial<RatesMap> = {};
  let fetchedCount = 0;

  if (bcvRes.status === 'fulfilled' && isValidPositiveNumber(bcvRes.value.promedio)) {
    rates.bcv = Number(bcvRes.value.promedio.toFixed(2));
    fetchedCount += 1;
  }

  if (paraleloRes.status === 'fulfilled' && isValidPositiveNumber(paraleloRes.value.promedio)) {
    rates.usdt = Number(paraleloRes.value.promedio.toFixed(2));
    fetchedCount += 1;
  }

  if (euroRes.status === 'fulfilled' && isValidPositiveNumber(euroRes.value.promedio)) {
    rates.euro = Number(euroRes.value.promedio.toFixed(2));
    fetchedCount += 1;
  }

  if (fetchedCount === 0) {
    throw new Error('No se pudo conectar con ve.dolarapi.com. Usando tasas guardadas.');
  }

  return {
    rates,
    fetchedCount,
    apiTimestamp: new Date().toISOString(),
  };
}

export function loadStoredState(): PersistedAppState {
  const fallback: PersistedAppState = {
    rates: { ...DEFAULT_RATES },
    previousRates: { ...DEFAULT_RATES },
    activeRate: 'bcv',
    lastUpdated: null,
    onlyAutoUpdateOnRise: false,
    history: [],
    lastAlert: null,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const bcv = isValidPositiveNumber(parsed.rates?.bcv) ? parsed.rates.bcv : DEFAULT_RATES.bcv;
    const usdt = isValidPositiveNumber(parsed.rates?.usdt) ? parsed.rates.usdt : DEFAULT_RATES.usdt;
    const euro = isValidPositiveNumber(parsed.rates?.euro) ? parsed.rates.euro : DEFAULT_RATES.euro;

    const prevBcv = isValidPositiveNumber(parsed.previousRates?.bcv)
      ? parsed.previousRates.bcv
      : bcv;
    const prevUsdt = isValidPositiveNumber(parsed.previousRates?.usdt)
      ? parsed.previousRates.usdt
      : usdt;
    const prevEuro = isValidPositiveNumber(parsed.previousRates?.euro)
      ? parsed.previousRates.euro
      : euro;

    const activeRate: RateKey =
      parsed.activeRate === 'bcv' || parsed.activeRate === 'usdt' || parsed.activeRate === 'euro'
        ? parsed.activeRate
        : 'bcv';

    return {
      rates: { bcv, usdt, euro },
      previousRates: { bcv: prevBcv, usdt: prevUsdt, euro: prevEuro },
      activeRate,
      lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : null,
      onlyAutoUpdateOnRise: Boolean(parsed.onlyAutoUpdateOnRise),
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 15) : [],
      lastAlert: parsed.lastAlert ?? null,
    };
  } catch {
    return fallback;
  }
}

export function saveStoredState(state: PersistedAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
