import { computeSignals, StrategyParams, defaultParams } from '../strategy/signals';
import { Candle } from '../types';

export interface ScanResult {
  symbol: string;
  direction: 'LONG' | 'SHORT' | 'WAIT';
  price: number;
  rsi: number | null;
  csi: number | null;
  cluster: string;
  bollinger: { middle: number | null; upper: number | null; lower: number | null };
  reasons: string[];
  turnover: number;
}

export function scanSymbol(symbol: string, candles: Candle[], params: StrategyParams = defaultParams): ScanResult {
  const sigs = computeSignals(candles, params);
  const last = sigs[sigs.length - 1];
  const c = candles[candles.length - 1];
  return {
    symbol,
    direction: (last?.direction as any) || 'WAIT',
    price: c?.close ?? 0,
    rsi: last?.rsi ?? null,
    csi: last?.csi ?? null,
    cluster: last?.cluster ?? 'neutral',
    bollinger: last?.bollinger ?? { middle: null, upper: null, lower: null },
    reasons: last?.reasons.map(r => r.message) ?? [],
    turnover: 0,
  };
}

export interface ScanItem {
  symbol: string;
  turnover: number;
}

export function filterByVolume(items: ScanItem[], minTurnover: number, topN?: number) {
  const filtered = items
    .filter(i => i.turnover >= minTurnover)
    .sort((a, b) => b.turnover - a.turnover);
  return topN ? filtered.slice(0, topN) : filtered;
}
