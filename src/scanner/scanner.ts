import { computeSignals, StrategyParams, defaultParams } from '../strategy/signals';
import { Candle } from '../types';

export interface ScanResult {
  symbol: string;
  direction: 'LONG' | 'SHORT' | 'WAIT';
  price: number;
  rsi: number | null;
  csi: number | null;
  cluster: string;
  reasons: string[];
}

export function scanSymbol(symbol: string, candles: Candle[], params: StrategyParams = defaultParams): ScanResult {
  const sigs = computeSignals(candles, params);
  const last = sigs[sigs.length - 1];
  return {
    symbol,
    direction: (last?.direction as any) || 'WAIT',
    price: candles[candles.length - 1]?.close ?? 0,
    rsi: last?.rsi ?? null,
    csi: last?.csi ?? null,
    cluster: last?.cluster ?? 'neutral',
    reasons: last?.reasons.map(r => r.message) ?? [],
  };
}

export function filterByVolume(items: { symbol: string; turnover: number }[], minTurnover: number) {
  return items.filter(i => i.turnover >= minTurnover).sort((a, b) => b.turnover - a.turnover);
}
