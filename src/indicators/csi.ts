export interface CsiOptions {
  volWindow?: number;
  zWindow?: number;
  atrPeriod?: number;
}

export function csi(candles: { high: number; low: number; open: number; close: number; volume: number }[], opts: CsiOptions = {}): (number | null)[] {
  const volWindow = opts.volWindow ?? 50;
  const zWindow = opts.zWindow ?? 50;
  const atrPeriod = opts.atrPeriod ?? 14;
  const n = candles.length;
  const out: (number | null)[] = new Array(n).fill(null);
  // true range
  const tr: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    if (i === 0) tr[i] = candles[i].high - candles[i].low;
    else {
      const prevClose = candles[i - 1].close;
      tr[i] = Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - prevClose),
        Math.abs(candles[i].low - prevClose)
      );
    }
  }
  for (let i = 0; i < n; i++) {
    // need enough history
    if (i < atrPeriod - 1) { out[i] = null; continue; }
    const c = candles[i];
    const range = c.high - c.low;
    const body = Math.abs(c.close - c.open);
    const bodyRatio = range === 0 ? 0 : body / range;
    // rolling max volume over window ending i
    let vMax = 0;
    const vStart = Math.max(0, i - volWindow + 1);
    for (let j = vStart; j <= i; j++) if (candles[j].volume > vMax) vMax = candles[j].volume;
    const volScore = vMax === 0 ? 0 : c.volume / vMax;
    // rolling z-score of range over window ending i
    const zStart = Math.max(0, i - zWindow + 1);
    const ranges: number[] = [];
    for (let j = zStart; j <= i; j++) ranges.push(candles[j].high - candles[j].low);
    const meanR = ranges.reduce((a, b) => a + b, 0) / ranges.length;
    const varR = ranges.reduce((a, b) => a + (b - meanR) ** 2, 0) / ranges.length;
    const sdR = Math.sqrt(varR);
    const rangeZRaw = sdR === 0 ? 0 : (range - meanR) / sdR;
    const rangeZ = Math.max(-3, Math.min(3, rangeZRaw));
    // ATR rolling mean over atrPeriod ending i
    let atrSum = 0;
    for (let j = i - atrPeriod + 1; j <= i; j++) atrSum += tr[j];
    const atr = atrSum / atrPeriod;
    const direction = c.close > c.open ? 1 : -1;
    const numerator = direction * (0.5 * bodyRatio + 0.3 * volScore + 0.2 * rangeZ);
    let val = atr === 0 ? 0 : numerator / atr;
    if (!isFinite(val)) val = 0;
    out[i] = val;
  }
  return out;
}
