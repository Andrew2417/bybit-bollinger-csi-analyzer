interface CacheEntry<T> {
  data: T;
  expiry: number;
}

export class MarketCache {
  private cache = new Map<string, CacheEntry<any>>();

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlMs: number) {
    this.cache.set(key, { data, expiry: Date.now() + ttlMs });
  }

  delete(key: string) { this.cache.delete(key); }
  clear() { this.cache.clear(); }
}

export const marketCache = new MarketCache();
