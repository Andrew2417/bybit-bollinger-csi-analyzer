// Bollinger Bands: SMA middle, std dev (population? sample?). Use sample std (n-1) typical. We'll use population? Let's use sample std dev (n-1) common in TA. Actually many use population. We'll parametrize? Keep simple: population std (n) for reproducibility? Standard Bollinger uses sample std. We'll use sample (n-1) with guard n<2.

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function stdDev(values: number[], period: number, sample = true): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 1) return out;
  for (let i = period - 1; i < values.length; i++) {
    const slice = values.slice(i - period + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / period;
    const sq = slice.reduce((a, b) => a + (b - mean) ** 2, 0);
    const denom = sample ? period - 1 : period;
    out[i] = Math.sqrt(sq / denom);
  }
  return out;
}

export function bollingerBands(closes: number[], period = 40, mult = 1): { middle: (number | null)[]; upper: (number | null)[]; lower: (number | null)[] } {
  const middle = sma(closes, period);
  const sd = stdDev(closes, period, true);
  const upper = middle.map((m, i) => (m === null || sd[i] === null) ? null : m + mult * (sd[i] as number));
  const lower = middle.map((m, i) => (m === null || sd[i] === null) ? null : m - mult * (sd[i] as number));
  return { middle, upper, lower };
}
