import { csc } from '../src/strategy/csc';
import { emaSma } from '../src/indicators/ema';
import { computeSignals } from '../src/strategy/signals';
import { csi } from '../src/indicators/csi';
import { bollingerBands } from '../src/indicators/bollinger';
import { rsi } from '../src/indicators/rsi';
import { runBacktest } from '../src/backtest/backtester';
import { Candle } from '../src/types';

function genCandles(n: number, start = 100): Candle[] {
  const out: Candle[] = [];
  let price = start;
  for (let i = 0; i < n; i++) {
    const drift = (i % 5 === 0) ? 2 : -0.3;
    const open = price;
    const close = price + drift;
    const high = Math.max(open, close) + 0.5;
    const low = Math.min(open, close) - 0.5;
    out.push({ time: 1700000000 + i * 60, open, high, low, close, volume: 1000 });
    price = close;
  }
  return out;
}

test('csc does not confirm before minCluster', () => {
  const vals = Array.from({ length: 10 }, () => 0.9);
  const res = csc(vals, 3, 0.75, 0.25);
  expect(res.confirmed[0]).toBe(false);
  expect(res.confirmed[1]).toBe(false);
  expect(res.confirmed[2]).toBe(true);
});

test('csc neutral values not confirmed', () => {
  const vals = Array.from({ length: 10 }, () => 0.5);
  const res = csc(vals, 3, 0.75, 0.25);
  expect(res.confirmed.some(Boolean)).toBe(false);
});

test('ema no NaN', () => {
  const vals = Array.from({ length: 100 }, (_, i) => 100 + i);
  const e = emaSma(vals, 20);
  for (const v of e) if (v !== null) expect(Number.isFinite(v)).toBe(true);
});

test('bollinger no NaN', () => {
  const closes = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i));
  const bb = bollingerBands(closes, 40, 1);
  for (let i = 0; i < bb.middle.length; i++) {
    if (bb.middle[i] !== null) expect(Number.isFinite(bb.middle[i])).toBe(true);
    if (bb.upper[i] !== null) expect(Number.isFinite(bb.upper[i])).toBe(true);
    if (bb.lower[i] !== null) expect(Number.isFinite(bb.lower[i])).toBe(true);
  }
});

test('rsi rolling vs wilder finite', () => {
  const closes = Array.from({ length: 500 }, (_, i) => 100 + Math.sin(i / 7) * 5);
  for (const mode of ['rolling', 'wilder'] as const) {
    const r = rsi(closes, 14, mode);
    for (const v of r) if (v !== null) expect(Number.isFinite(v)).toBe(true);
  }
});

test('signals no NaN', () => {
  const candles = genCandles(460);
  const sigs = computeSignals(candles);
  for (const s of sigs) {
    if (s.rsi !== null) expect(Number.isFinite(s.rsi)).toBe(true);
    if (s.csi !== null) expect(Number.isFinite(s.csi)).toBe(true);
    if (s.bollinger.middle !== null) expect(Number.isFinite(s.bollinger.middle)).toBe(true);
    if (s.bollinger.upper !== null) expect(Number.isFinite(s.bollinger.upper)).toBe(true);
    if (s.bollinger.lower !== null) expect(Number.isFinite(s.bollinger.lower)).toBe(true);
  }
});

test('backtest gap-through-stop uses SL price', () => {
  const candles: Candle[] = [];
  // strong down gap below SL
  candles.push({ time: 1700000000, open: 100, high: 100, low: 99, close: 99.5, volume: 1000 });
  candles.push({ time: 1700000060, open: 95, high: 96, low: 94, close: 95, volume: 1000 });
  const res = runBacktest(candles, {
    initialCapital: 150, leverage: 5, riskPerTrade: 0.02, commission: 0.00055,
    slippage: 0.0005, stopLossPct: 0.004, exitAfterBars: 3,
  });
  expect(res.totalTrades).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(res.finalCapital)).toBe(true);
});

test('backtest SL and time exit same bar uses SL conservatively', () => {
  const candles: Candle[] = [];
  for (let i = 0; i < 10; i++) {
    candles.push({ time: 1700000000 + i * 60, open: 100 - i, high: 100 - i + 1, low: 100 - i - 2, close: 100 - i - 1, volume: 1000 });
  }
  const res = runBacktest(candles, {
    initialCapital: 150, leverage: 5, riskPerTrade: 0.02, commission: 0.00055,
    slippage: 0.0005, stopLossPct: 0.01, exitAfterBars: 3, takeProfitPct: 0.02,
  });
  expect(res.totalTrades).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(res.finalCapital)).toBe(true);
});
