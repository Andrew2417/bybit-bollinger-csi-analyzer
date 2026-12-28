export type RsiMode = 'rolling' | 'wilder';

export function rsi(closes: number[], period = 450, mode: RsiMode = 'rolling'): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (period <= 0 || closes.length < period + 1) return out;
  const gains: number[] = new Array(closes.length).fill(0);
  const losses: number[] = new Array(closes.length).fill(0);
  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains[i] = diff; else losses[i] = -diff;
  }
  if (mode === 'rolling') {
    let gSum = 0, lSum = 0;
    for (let i = 1; i <= period; i++) { gSum += gains[i]; lSum += losses[i]; }
    // first valid at index period
    let ag = gSum / period;
    let al = lSum / period;
    const rs = al === 0 ? Infinity : ag / al;
    out[period] = 100 - 100 / (1 + rs);
    for (let i = period + 1; i < closes.length; i++) {
      gSum = gSum - gains[i - period] + gains[i];
      lSum = lSum - losses[i - period] + losses[i];
      ag = gSum / period;
      al = lSum / period;
      const rs2 = al === 0 ? Infinity : ag / al;
      out[i] = 100 - 100 / (1 + rs2);
    }
  } else {
    // Wilder smoothing
    let ag = 0, al = 0;
    for (let i = 1; i <= period; i++) { ag += gains[i]; al += losses[i]; }
    ag /= period; al /= period;
    out[period] = 100 - 100 / (1 + (al === 0 ? Infinity : ag / al));
    for (let i = period + 1; i < closes.length; i++) {
      ag = (ag * (period - 1) + gains[i]) / period;
      al = (al * (period - 1) + losses[i]) / period;
      out[i] = 100 - 100 / (1 + (al === 0 ? Infinity : ag / al));
    }
  }
  return out;
}
