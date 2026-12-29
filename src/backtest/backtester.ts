import { Candle } from '../types';
import { computeSignals, StrategyParams, defaultParams } from '../strategy/signals';

export interface BacktestParams extends StrategyParams {
  initialCapital: number;
  leverage: number;
  riskPerTrade: number; // 0.02
  commission: number; // per side fraction
  slippage: number; // fraction
  stopLossPct: number; // 0.004
  exitAfterBars: number; // 3
  takeProfitPct?: number;
  allowConcurrent?: boolean;
}

export interface Trade {
  entryTime: number;
  exitTime: number;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  exitPrice: number;
  qty: number;
  pnl: number;
  fees: number;
  barsHeld: number;
  exitReason: 'SL' | 'TIME' | 'TP';
}

export interface BacktestResult {
  trades: Trade[];
  equity: number[];
  initialCapital: number;
  finalCapital: number;
  netPnl: number;
  returnPct: number;
  maxDrawdown: number;
  winRate: number;
  profitFactor: number;
  totalTrades: number;
  wins: number;
  losses: number;
  avgWin: number;
  avgLoss: number;
  maxLosingStreak: number;
  fees: number;
  funding: number;
  longTrades: number;
  shortTrades: number;
  avgHold: number;
}

export function runBacktest(candles: Candle[], params: BacktestParams): BacktestResult {
  const p = { ...defaultParams, ...params };
  const signals = computeSignals(candles, p);
  let capital = p.initialCapital;
  const equity: number[] = [capital];
  const trades: Trade[] = [];
  let open: { dir: 'LONG' | 'SHORT'; entryIdx: number; entryPrice: number; qty: number; sl: number; tp?: number; entryFee: number } | null = null;
  let maxEq = capital, maxDd = 0;
  let feeTotal = 0;
  let loseStreak = 0, maxLoseStreak = 0;
  let wins = 0, losses = 0, sumWin = 0, sumLoss = 0;
  let longTrades = 0, shortTrades = 0, holdSum = 0;
  const processed = new Set<number>();

  for (let i = 1; i < candles.length; i++) {
    // check exit on current bar open? We enter at open of next after signal. Handle exit first.
    if (open) {
      const c = candles[i];
      const barsHeld = i - open.entryIdx;
      let exitPrice: number | null = null;
      let reason: Trade['exitReason'] | null = null;
      // SL check using low/high
      if (open.dir === 'LONG') {
        if (c.low <= open.sl) { exitPrice = open.sl; reason = 'SL'; }
      } else {
        if (c.high >= open.sl) { exitPrice = open.sl; reason = 'SL'; }
      }
      // time exit
      if (exitPrice === null && barsHeld >= p.exitAfterBars) {
        exitPrice = c.open; reason = 'TIME';
      }
      // TP
      if (exitPrice === null && open.tp) {
        if (open.dir === 'LONG' && c.high >= open.tp) { exitPrice = open.tp; reason = 'TP'; }
        if (open.dir === 'SHORT' && c.low <= open.tp) { exitPrice = open.tp; reason = 'TP'; }
      }
      // conservative: if both SL and TIME same bar, SL already handled first
      if (exitPrice !== null) {
        const slip = p.slippage;
        const execExit = open.dir === 'LONG' ? exitPrice * (1 - slip) : exitPrice * (1 + slip);
        const pnl = open.dir === 'LONG'
          ? (execExit - open.entryPrice) * open.qty
          : (open.entryPrice - execExit) * open.qty;
        const exitFee = execExit * open.qty * p.commission;
        feeTotal += exitFee;
        capital += pnl - exitFee;
        trades.push({
          entryTime: candles[open.entryIdx].time,
          exitTime: c.time,
          direction: open.dir,
          entryPrice: open.entryPrice,
          exitPrice: execExit,
          qty: open.qty,
          pnl: pnl - exitFee,
          fees: open.entryFee + exitFee,
          barsHeld,
          exitReason: reason!,
        });
        if (open.dir === 'LONG') longTrades++; else shortTrades++;
        holdSum += barsHeld;
        if (pnl - exitFee >= 0) { wins++; sumWin += (pnl - exitFee); loseStreak = 0; }
        else { losses++; sumLoss += Math.abs(pnl - exitFee); loseStreak++; if (loseStreak > maxLoseStreak) maxLoseStreak = loseStreak; }
        open = null;
      }
    }

    // entry: signal at previous candle i-1? Signal computed for candle i-1, enter at open of i
    if (!open && i > 0) {
      const sig = signals[i - 1];
      if (sig && (sig.direction === 'LONG' || sig.direction === 'SHORT') && !processed.has(i - 1)) {
        processed.add(i - 1);
        const dir = sig.direction as 'LONG' | 'SHORT';
        const entryRaw = candles[i].open;
        const slip = p.slippage;
        const entryPrice = dir === 'LONG' ? entryRaw * (1 + slip) : entryRaw * (1 - slip);
        const slPrice = dir === 'LONG' ? entryPrice * (1 - p.stopLossPct) : entryPrice * (1 + p.stopLossPct);
        const tpPrice = p.takeProfitPct ? (dir === 'LONG' ? entryPrice * (1 + p.takeProfitPct) : entryPrice * (1 - p.takeProfitPct)) : undefined;
        // position size by risk
        const riskAmount = capital * p.riskPerTrade;
        const stopDist = Math.abs(entryPrice - slPrice);
        let qty = stopDist > 0 ? riskAmount / stopDist : 0;
        // leverage/margin cap
        const notional = qty * entryPrice;
        const maxNotional = capital * p.leverage;
        if (notional > maxNotional && maxNotional > 0) qty = maxNotional / entryPrice;
        const entryFee = entryPrice * qty * p.commission;
        feeTotal += entryFee;
        capital -= entryFee;
        if (qty > 0) {
          open = { dir, entryIdx: i, entryPrice, qty, sl: slPrice, tp: tpPrice, entryFee };
        }
      }
    }

    equity.push(capital + (open ? (open.dir === 'LONG' ? (candles[i].close - open.entryPrice) * open.qty : (open.entryPrice - candles[i].close) * open.qty) : 0));
    if (equity[equity.length-1] > maxEq) maxEq = equity[equity.length-1];
    const dd = (maxEq - equity[equity.length-1]) / maxEq;
    if (dd > maxDd) maxDd = dd;
  }

  // close open at end
  if (open) {
    const last = candles[candles.length - 1];
    const execExit = open.dir === 'LONG' ? last.close * (1 - p.slippage) : last.close * (1 + p.slippage);
    const pnl = open.dir === 'LONG' ? (execExit - open.entryPrice) * open.qty : (open.entryPrice - execExit) * open.qty;
    const exitFee = execExit * open.qty * p.commission;
    feeTotal += exitFee;
    capital += pnl - exitFee;
    trades.push({ entryTime: candles[open.entryIdx].time, exitTime: last.time, direction: open.dir, entryPrice: open.entryPrice, exitPrice: execExit, qty: open.qty, pnl: pnl - exitFee, fees: open.entryFee + exitFee, barsHeld: candles.length - 1 - open.entryIdx, exitReason: 'TIME' });
    if (open.dir === 'LONG') longTrades++; else shortTrades++;
    holdSum += candles.length - 1 - open.entryIdx;
    if (pnl - exitFee >= 0) { wins++; sumWin += (pnl - exitFee); } else { losses++; sumLoss += Math.abs(pnl - exitFee); }
    open = null;
    equity[equity.length - 1] = capital;
  }

  const grossProfit = sumWin;
  const grossLoss = sumLoss;
  const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? Infinity : 0) : grossProfit / grossLoss;
  return {
    trades,
    equity,
    initialCapital: p.initialCapital,
    finalCapital: capital,
    netPnl: capital - p.initialCapital,
    returnPct: ((capital - p.initialCapital) / p.initialCapital) * 100,
    maxDrawdown: maxDd * 100,
    winRate: trades.length ? (wins / trades.length) * 100 : 0,
    profitFactor,
    totalTrades: trades.length,
    wins,
    losses,
    avgWin: wins ? sumWin / wins : 0,
    avgLoss: losses ? sumLoss / losses : 0,
    maxLosingStreak: maxLoseStreak,
    fees: feeTotal,
    funding: 0,
    longTrades,
    shortTrades,
    avgHold: trades.length ? holdSum / trades.length : 0,
  };
}
