import { Candle } from '../types';
import { computeSignals, StrategyParams, defaultParams } from '../strategy/signals';

export interface BacktestParams extends StrategyParams {
  initialCapital: number;
  leverage: number;
  riskPerTrade: number;
  commission: number;
  slippage: number;
  stopLossPct: number;
  exitAfterBars: number;
  takeProfitPct?: number;
  allowConcurrent?: boolean;
  fundingRate?: number; // per bar fraction (8h default)
  minQtyStep?: number;
  minNotional?: number;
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
  funding: number;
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
  sharpeRatio: number;
  sortinoRatio: number;
  expectancy: number;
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
  longWinRate: number;
  shortWinRate: number;
  longPnl: number;
  shortPnl: number;
}

export function runBacktest(candles: Candle[], params: BacktestParams): BacktestResult {
  const p = { ...defaultParams, ...params };
  const signals = computeSignals(candles, p);
  let capital = p.initialCapital;
  const equity: number[] = [capital];
  const trades: Trade[] = [];
  let opens: Array<{ dir: 'LONG' | 'SHORT'; entryIdx: number; entryPrice: number; qty: number; sl: number; tp?: number; entryFee: number }> = [];
  let maxEq = capital, maxDd = 0;
  let feeTotal = 0, fundingTotal = 0;
  let loseStreak = 0, maxLoseStreak = 0;
  let wins = 0, losses = 0, sumWin = 0, sumLoss = 0;
  let longTrades = 0, shortTrades = 0, holdSum = 0;
  let longWins = 0, shortWins = 0, longPnl = 0, shortPnl = 0;
  const processed = new Set<number>();

  const returns: number[] = [];

  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];

    // Funding accrual on open positions every bar
    for (const op of opens) {
      const notional = op.qty * op.entryPrice;
      const funding = notional * (p.fundingRate ?? 0);
      fundingTotal += funding;
      capital -= funding;
    }

    // Exits first
    const stillOpen: typeof opens = [];
    for (const op of opens) {
      const barsHeld = i - op.entryIdx;
      let exitPrice: number | null = null;
      let reason: Trade['exitReason'] | null = null;

      // SL using low/high (gap-through-stop -> fill at SL price conservatively)
      if (op.dir === 'LONG') {
        if (c.low <= op.sl) { exitPrice = op.sl; reason = 'SL'; }
      } else {
        if (c.high >= op.sl) { exitPrice = op.sl; reason = 'SL'; }
      }

      // Time exit
      if (exitPrice === null && barsHeld >= p.exitAfterBars) {
        exitPrice = c.open; reason = 'TIME';
      }

      // TP
      if (exitPrice === null && op.tp) {
        if (op.dir === 'LONG' && c.high >= op.tp) { exitPrice = op.tp; reason = 'TP'; }
        if (op.dir === 'SHORT' && c.low <= op.tp) { exitPrice = op.tp; reason = 'TP'; }
      }

      if (exitPrice !== null) {
        const slip = p.slippage;
        const execExit = op.dir === 'LONG' ? exitPrice * (1 - slip) : exitPrice * (1 + slip);
        const pnl = op.dir === 'LONG'
          ? (execExit - op.entryPrice) * op.qty
          : (op.entryPrice - execExit) * op.qty;
        const exitFee = execExit * op.qty * p.commission;
        feeTotal += exitFee;
        capital += pnl - exitFee;
        const tradePnl = pnl - exitFee;
        trades.push({
          entryTime: candles[op.entryIdx].time,
          exitTime: c.time,
          direction: op.dir,
          entryPrice: op.entryPrice,
          exitPrice: execExit,
          qty: op.qty,
          pnl: tradePnl,
          fees: op.entryFee + exitFee,
          funding: 0,
          barsHeld,
          exitReason: reason!,
        });
        if (op.dir === 'LONG') { longTrades++; longPnl += tradePnl; if (tradePnl >= 0) longWins++; }
        else { shortTrades++; shortPnl += tradePnl; if (tradePnl >= 0) shortWins++; }
        holdSum += barsHeld;
        if (tradePnl >= 0) { wins++; sumWin += tradePnl; loseStreak = 0; }
        else { losses++; sumLoss += Math.abs(tradePnl); loseStreak++; if (loseStreak > maxLoseStreak) maxLoseStreak = loseStreak; }
        returns.push(tradePnl / (op.entryPrice * op.qty));
      } else {
        stillOpen.push(op);
      }
    }
    opens = stillOpen;

    // Entries
    if (!p.allowConcurrent && opens.length > 0) {
      // skip new entries while a position is open
    } else {
      const sig = signals[i - 1];
      if (sig && (sig.direction === 'LONG' || sig.direction === 'SHORT') && !processed.has(i - 1)) {
        processed.add(i - 1);
        const dir = sig.direction as 'LONG' | 'SHORT';
        const entryRaw = candles[i].open;
        const slip = p.slippage;
        const entryPrice = dir === 'LONG' ? entryRaw * (1 + slip) : entryRaw * (1 - slip);
        const slPrice = dir === 'LONG' ? entryPrice * (1 - p.stopLossPct) : entryPrice * (1 + p.stopLossPct);
        const tpPrice = p.takeProfitPct ? (dir === 'LONG' ? entryPrice * (1 + p.takeProfitPct) : entryPrice * (1 - p.takeProfitPct)) : undefined;

        const riskAmount = capital * p.riskPerTrade;
        const stopDist = Math.abs(entryPrice - slPrice);
        let qty = stopDist > 0 ? riskAmount / stopDist : 0;

        const notional = qty * entryPrice;
        const maxNotional = capital * p.leverage;
        if (notional > maxNotional && maxNotional > 0) qty = maxNotional / entryPrice;

        // min qty step
        if (p.minQtyStep && p.minQtyStep > 0) qty = Math.floor(qty / p.minQtyStep) * p.minQtyStep;

        const entryFee = entryPrice * qty * p.commission;
        feeTotal += entryFee;
        capital -= entryFee;

        if (qty > 0) {
          const finalNotional = qty * entryPrice;
          if (!p.minNotional || finalNotional >= p.minNotional) {
            opens.push({ dir, entryIdx: i, entryPrice, qty, sl: slPrice, tp: tpPrice, entryFee });
          } else {
            capital += entryFee; // refund if below min notional
            feeTotal -= entryFee;
          }
        }
      }
    }

    // Equity mark-to-market
    let unrealized = 0;
    for (const op of opens) {
      unrealized += op.dir === 'LONG' ? (c.close - op.entryPrice) * op.qty : (op.entryPrice - c.close) * op.qty;
    }
    equity.push(capital + unrealized);
    if (equity[equity.length - 1] > maxEq) maxEq = equity[equity.length - 1];
    const dd = (maxEq - equity[equity.length - 1]) / maxEq;
    if (dd > maxDd) maxDd = dd;
  }

  // Close all open at end
  for (const op of opens) {
    const last = candles[candles.length - 1];
    const execExit = op.dir === 'LONG' ? last.close * (1 - p.slippage) : last.close * (1 + p.slippage);
    const pnl = op.dir === 'LONG' ? (execExit - op.entryPrice) * op.qty : (op.entryPrice - execExit) * op.qty;
    const exitFee = execExit * op.qty * p.commission;
    feeTotal += exitFee;
    capital += pnl - exitFee;
    const tradePnl = pnl - exitFee;
    trades.push({
      entryTime: candles[op.entryIdx].time,
      exitTime: last.time,
      direction: op.dir,
      entryPrice: op.entryPrice,
      exitPrice: execExit,
      qty: op.qty,
      pnl: tradePnl,
      fees: op.entryFee + exitFee,
      funding: 0,
      barsHeld: candles.length - 1 - op.entryIdx,
      exitReason: 'TIME',
    });
    if (op.dir === 'LONG') { longTrades++; longPnl += tradePnl; if (tradePnl >= 0) longWins++; }
    else { shortTrades++; shortPnl += tradePnl; if (tradePnl >= 0) shortWins++; }
    holdSum += candles.length - 1 - op.entryIdx;
    if (tradePnl >= 0) { wins++; sumWin += tradePnl; loseStreak = 0; }
    else { losses++; sumLoss += Math.abs(tradePnl); loseStreak++; if (loseStreak > maxLoseStreak) maxLoseStreak = loseStreak; }
    returns.push(tradePnl / (op.entryPrice * op.qty));
  }
  equity[equity.length - 1] = capital;

  const grossProfit = sumWin;
  const grossLoss = sumLoss;
  const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? Infinity : 0) : grossProfit / grossLoss;

  // Sharpe / Sortino (per-trade returns, annualized approx)
  const meanRet = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const varRet = returns.length ? returns.reduce((a, b) => a + (b - meanRet) ** 2, 0) / returns.length : 0;
  const sdRet = Math.sqrt(varRet);
  const sharpeRatio = sdRet > 0 ? (meanRet / sdRet) * Math.sqrt(252) : 0;
  const downsideReturns = returns.filter(r => r < 0);
  const downsideSd = downsideReturns.length
    ? Math.sqrt(downsideReturns.reduce((a, b) => a + b ** 2, 0) / downsideReturns.length)
    : 0;
  const sortinoRatio = downsideSd > 0 ? (meanRet / downsideSd) * Math.sqrt(252) : 0;
  const expectancy = returns.length ? meanRet : 0;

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
    sharpeRatio,
    sortinoRatio,
    expectancy,
    totalTrades: trades.length,
    wins,
    losses,
    avgWin: wins ? sumWin / wins : 0,
    avgLoss: losses ? sumLoss / losses : 0,
    maxLosingStreak: maxLoseStreak,
    fees: feeTotal,
    funding: fundingTotal,
    longTrades,
    shortTrades,
    avgHold: trades.length ? holdSum / trades.length : 0,
    longWinRate: longTrades ? (longWins / longTrades) * 100 : 0,
    shortWinRate: shortTrades ? (shortWins / shortTrades) * 100 : 0,
    longPnl,
    shortPnl,
  };
}

export function runWalkForward(candles: Candle[], params: BacktestParams, trainPct = 0.6, valPct = 0.2) {
  const n = candles.length;
  const trainEnd = Math.floor(n * trainPct);
  const valEnd = Math.floor(n * (trainPct + valPct));
  const train = candles.slice(0, trainEnd);
  const val = candles.slice(trainEnd, valEnd);
  const test = candles.slice(valEnd);
  const trainRes = runBacktest(train, params);
  const valRes = runBacktest(val, params);
  const testRes = runBacktest(test, params);
  return { train: trainRes, validation: valRes, test: testRes };
}
