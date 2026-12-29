import { runBacktest } from '../src/backtest/backtester';
import { computeSignals, defaultParams } from '../src/strategy/signals';
import { Candle } from '../src/types';

function genCandles(n: number): Candle[] {
  const out: Candle[] = [];
  let price = 100;
  for (let i = 0; i < n; i++) {
    const drift = (i % 7 === 0) ? 3 : -0.5;
    const open = price;
    const close = price + drift;
    const high = Math.max(open, close) + 0.5;
    const low = Math.min(open, close) - 0.5;
    out.push({ time: 1700000000 + i * 60, open, high, low, close, volume: 1000 });
    price = close;
  }
  return out;
}

test('backtest runs and fees non-negative', () => {
  const candles = genCandles(200);
  const res = runBacktest(candles, {
    initialCapital: 150,
    leverage: 5,
    riskPerTrade: 0.02,
    commission: 0.00055,
    slippage: 0.0005,
    stopLossPct: 0.004,
    exitAfterBars: 3,
  });
  expect(res.totalTrades).toBeGreaterThanOrEqual(0);
  expect(res.fees).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(res.finalCapital)).toBe(true);
});

test('signals no NaN', () => {
  const candles = genCandles(460);
  const sigs = computeSignals(candles, defaultParams);
  for (const s of sigs) {
    if (s.rsi !== null) expect(Number.isFinite(s.rsi)).toBe(true);
    if (s.csi !== null) expect(Number.isFinite(s.csi)).toBe(true);
  }
});
