import { Candle } from '../types';
import { bollingerBands } from '../indicators/bollinger';
import { rsi as rsiFn } from '../indicators/rsi';
import { csi as csiFn } from '../indicators/csi';
import { csc } from './csc';
import { emaSma } from '../indicators/ema';
import { Signal, SignalDirection, SignalReason } from '../types';

export interface StrategyParams {
  bbPeriod: number;
  bbMult: number;
  rsiPeriod: number;
  rsiMode: 'rolling' | 'wilder';
  rsiLongThreshold: number; // 60
  rsiShortThreshold: number; // 40
  csiVolWindow: number;
  csiZWindow: number;
  csiAtrPeriod: number;
  minCluster: number;
  bullQ: number;
  bearQ: number;
  riskPerTrade: number;
  cscLookback?: number;
  emaEnabled: boolean;
  emaPeriod: number;
  emaTrendFilter: 'price_above' | 'price_below' | 'none';
}

export const defaultParams: StrategyParams = {
  bbPeriod: 40,
  bbMult: 1,
  rsiPeriod: 450,
  rsiMode: 'rolling',
  rsiLongThreshold: 60,
  rsiShortThreshold: 40,
  riskPerTrade: 0.02,
  csiVolWindow: 50,
  csiZWindow: 50,
  csiAtrPeriod: 14,
  minCluster: 3,
  bullQ: 0.75,
  bearQ: 0.25,
  emaEnabled: false,
  emaPeriod: 50,
  emaTrendFilter: 'none',
};

export function computeSignals(candles: Candle[], params: StrategyParams = defaultParams): Signal[] {
  const closes = candles.map(c => c.close);
  const bb = bollingerBands(closes, params.bbPeriod, params.bbMult);
  const rsiVals = rsiFn(closes, params.rsiPeriod, params.rsiMode);
  const csiVals = csiFn(candles, { volWindow: params.csiVolWindow, zWindow: params.csiZWindow, atrPeriod: params.csiAtrPeriod });
  const cscRes = csc(csiVals, params.minCluster, params.bullQ, params.bearQ, params.cscLookback);
  const emaVals = params.emaEnabled ? emaSma(closes, params.emaPeriod) : new Array(closes.length).fill(null);

  const out: Signal[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const reasons: SignalReason[] = [];
    const rsiV = rsiVals[i];
    const csiV = csiVals[i];
    const csiPrev = i > 0 ? csiVals[i - 1] : null;
    const cluster = cscRes.sentiment[i];
    const confirmed = cscRes.confirmed[i];
    const middle = bb.middle[i];
    const upper = bb.upper[i];
    const lower = bb.lower[i];
    const emaV = emaVals[i];
    let emaFilterPassed = true;
    if (params.emaEnabled && emaV !== null) {
      if (params.emaTrendFilter === 'price_above') emaFilterPassed = c.close > emaV;
      else if (params.emaTrendFilter === 'price_below') emaFilterPassed = c.close < emaV;
    }

    let direction: SignalDirection = 'WAIT';
    // LONG
    const longCond = lower !== null && c.close < lower &&
      csiV !== null && csiV > 0 &&
      csiPrev !== null && csiV > csiPrev &&
      cluster === 'bull' && confirmed &&
      rsiV !== null && rsiV < params.rsiLongThreshold &&
      emaFilterPassed;
    // SHORT
    const shortCond = upper !== null && c.close > upper &&
      csiV !== null && csiV < 0 &&
      csiPrev !== null && csiV < csiPrev &&
      cluster === 'bear' && confirmed &&
      rsiV !== null && rsiV > params.rsiShortThreshold &&
      emaFilterPassed;

    if (longCond) {
      direction = 'LONG';
      reasons.push({ code: 'LONG', message: 'All LONG conditions met' });
    } else if (shortCond) {
      direction = 'SHORT';
      reasons.push({ code: 'SHORT', message: 'All SHORT conditions met' });
    } else {
      // reasons for not
      if (lower !== null && c.close >= lower) reasons.push({ code: 'NO_BB_LOW', message: 'Close not below lower band' });
      if (upper !== null && c.close <= upper) reasons.push({ code: 'NO_BB_HIGH', message: 'Close not above upper band' });
    }

    out.push({
      symbol: '',
      timeframe: '',
      time: c.time,
      direction,
      entry: c.close,
      stopLoss: 0,
      reasons,
      rsi: rsiV,
      csi: csiV,
      cluster,
      bollinger: { middle, upper, lower },
      emaFilterPassed,
    });
  }
  return out;
}
