export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length === 0) return out;
  const k = 2 / (period + 1);
  // start at first value
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i === 0) { prev = values[i]; out[i] = prev; continue; }
    if (prev === null) { prev = values[i]; out[i] = prev; continue; }
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  // Actually standard: first EMA = SMA(period). But simple seed acceptable? Better use SMA seed.
  return out;
}
// Replace with SMA-seeded EMA:
export function emaSma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  let prev = sum / period;
  out[period - 1] = prev;
  const k = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}
