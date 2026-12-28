export type ClusterState = 'bull' | 'bear' | 'neutral';

export interface CscResult {
  sentiment: ClusterState[];
  confirmed: boolean[]; // cluster confirmed at this index
}

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function csc(csiValues: (number | null)[], minCluster = 3, bullQ = 0.75, bearQ = 0.25, lookback?: number): CscResult {
  const n = csiValues.length;
  const sentiment: ClusterState[] = new Array(n).fill('neutral');
  const confirmed: boolean[] = new Array(n).fill(false);
  // running counts of consecutive same sentiment
  let runDir: ClusterState = 'neutral';
  let runLen = 0;
  for (let i = 0; i < n; i++) {
    const v = csiValues[i];
    if (v === null || !isFinite(v)) { sentiment[i] = 'neutral'; runDir = 'neutral'; runLen = 0; continue; }
    // historical sample up to i
    const start = lookback ? Math.max(0, i - lookback + 1) : 0;
    const sample: number[] = [];
    for (let j = start; j <= i; j++) {
      const x = csiValues[j];
      if (x !== null && isFinite(x)) sample.push(x);
    }
    if (sample.length < minCluster) { sentiment[i] = 'neutral'; runDir = 'neutral'; runLen = 0; continue; }
    const sorted = [...sample].sort((a, b) => a - b);
    const bullThresh = quantile(sorted, bullQ);
    const bearThresh = quantile(sorted, bearQ);
    let s: ClusterState = 'neutral';
    if (v >= bullThresh) s = 'bull';
    else if (v <= bearThresh) s = 'bear';
    sentiment[i] = s;
    if (s === runDir && s !== 'neutral') runLen++;
    else { runDir = s; runLen = s === 'neutral' ? 0 : 1; }
    if (runLen >= minCluster) confirmed[i] = true;
  }
  return { sentiment, confirmed };
}
