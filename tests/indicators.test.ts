import { bollingerBands } from '../src/indicators/bollinger';
import { rsi } from '../src/indicators/rsi';
import { csi } from '../src/indicators/csi';
import { csc } from '../src/strategy/csc';

test('bollinger middle is sma', () => {
  const closes = [1,2,3,4,5,6,7,8,9,10];
  const bb = bollingerBands(closes, 3, 1);
  expect(bb.middle[2]).toBeCloseTo(2, 5);
  expect(bb.upper[2]).not.toBeNull();
});

test('rsi no NaN', () => {
  const closes = Array.from({length: 500}, (_,i)=> 100 + Math.sin(i/10));
  const r = rsi(closes, 14, 'rolling');
  for (const v of r) if (v !== null) expect(isFinite(v)).toBe(true);
});

test('csi handles zero range', () => {
  const candles = Array.from({length: 30}, (_,i)=> ({ high:5, low:5, open:5, close:5, volume:1 }));
  const c = csi(candles, { atrPeriod: 5 });
  for (const v of c) if (v !== null) expect(isFinite(v as number)).toBe(true);
});

test('csc no look-ahead confirmation only after minCluster', () => {
  const vals = [0.1,0.2,0.3,0.9,0.95,0.99,0.9,0.85,0.8];
  const res = csc(vals, 3, 0.75, 0.25);
  // first confirmed should not be before index 2 at earliest
  expect(res.confirmed[0]).toBe(false);
  expect(res.confirmed[1]).toBe(false);
});
