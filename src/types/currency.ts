export type RateKey = 'bcv' | 'usdt' | 'euro';

export interface RatesMap {
  bcv: number;
  usdt: number;
  euro: number;
}

export interface RateChangeItem {
  key: RateKey;
  label: string;
  previousRate: number;
  newRate: number;
  pctChange: number;
  direction: 'up' | 'down';
}

export interface RateAlert {
  id: string;
  timestamp: string;
  source: 'DolarAPI' | 'Manual';
  hasRise: boolean;
  changes: RateChangeItem[];
  skippedLowerMessage?: string;
}

export interface UpdateHistoryEntry {
  id: string;
  timestamp: string;
  source: 'DolarAPI' | 'Manual';
  rates: RatesMap;
  note?: string;
}

export interface PersistedAppState {
  rates: RatesMap;
  previousRates: RatesMap;
  activeRate: RateKey;
  lastUpdated: string | null;
  onlyAutoUpdateOnRise: boolean;
  history: UpdateHistoryEntry[];
  lastAlert: RateAlert | null;
}
