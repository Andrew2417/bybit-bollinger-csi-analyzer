const BASE = 'https://api.bybit.com';

async function get(path: string, params: Record<string, string | number> = {}) {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const url = `${BASE}${path}${qs ? '?' + qs : ''}`;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.retCode !== 0) throw new Error(json.retMsg || 'Bybit error');
    return json.result;
  } finally {
    clearTimeout(t);
  }
}

export async function fetchKlines(symbol: string, interval: string, limit = 200, start?: number, end?: number) {
  const params: any = { category: 'linear', symbol, interval, limit };
  if (start) params.start = start;
  if (end) params.end = end;
  return get('/v5/market/kline', params);
}

export async function fetchTickers(symbol?: string) {
  const params: any = { category: 'linear' };
  if (symbol) params.symbol = symbol;
  return get('/v5/market/tickers', params);
}

export async function fetchInstruments() {
  return get('/v5/market/instruments-info', { category: 'linear' });
}

export async function fetchFunding(symbol: string) {
  return get('/v5/market/funding/history', { category: 'linear', symbol, limit: 10 });
}
