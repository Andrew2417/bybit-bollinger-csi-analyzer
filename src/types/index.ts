export interface Candle {
  time: number; // unix seconds open time
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorPoint<T = number> {
  time: number;
  value: T | null;
}

export interface BollingerResult {
  middle: number | null;
  upper: number | null;
  lower: number | null;
}

export interface SignalReason {
  code: string;
  message: string;
  value?: number;
  threshold?: number;
}

export type SignalDirection = 'LONG' | 'SHORT' | 'WAIT';

export interface Signal {
  symbol: string;
  timeframe: string;
  time: number;
  direction: SignalDirection;
  entry: number;
  stopLoss: number;
  reasons: SignalReason[];
  rsi: number | null;
  csi: number | null;
  cluster: 'bull' | 'bear' | 'neutral';
  bollinger: BollingerResult;
  emaFilterPassed: boolean;
}
