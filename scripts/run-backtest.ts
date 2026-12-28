import { runBacktest } from '../src/backtest/backtester';
import { Candle } from '../src/types';

function genCandles(n: number): Candle[] {
  const out: Candle[] = [];
  let price = 100;
  for (let i = 0; i < n; i++) {
    const drift = (Math.random() - 0.5) * 2;
    const open = price;
    const close = price + drift;
    const high = Math.max(open, close) + Math.random();
    const low = Math.min(open, close) - Math.random();
    out.push({ time: 1700000000 + i * 60, open, high, low, close, volume: 1000 + Math.random() * 500 });
    price = close;
  }
  return out;
}

const candles = genCandles(500);
const res = runBacktest(candles, {
  initialCapital: 150,
  leverage: 5,
  riskPerTrade: 0.02,
  commission: 0.00055,
  slippage: 0.0005,
  stopLossPct: 0.004,
  exitAfterBars: 3,
});
console.log(JSON.stringify({
  initialCapital: res.initialCapital,
  finalCapital: res.finalCapital,
  netPnl: res.netPnl,
  returnPct: res.returnPct,
  maxDrawdown: res.maxDrawdown,
  winRate: res.winRate,
  profitFactor: res.profitFactor,
  totalTrades: res.totalTrades,
  wins: res.wins,
  losses: res.losses,
  fees: res.fees,
  avgHold: res.avgHold,
}, null, 2));
console.log('trades:', res.trades.length);
