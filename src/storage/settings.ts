export interface AppSettings {
  apiKey: string;
  apiSecret: string;
  maxOrderValue: number;
  maxOpenOrders: number;
  riskPerTrade: number;
  avgHoldBars: number;
  leverage: number;
}

export const defaultSettings: AppSettings = {
  apiKey: '',
  apiSecret: '',
  maxOrderValue: 100,
  maxOpenOrders: 3,
  riskPerTrade: 0.02,
  avgHoldBars: 3,
  leverage: 5,
};

let cache: AppSettings | null = null;

export async function loadSettings(): Promise<AppSettings> {
  if (cache) return cache;
  try {
    const AsyncStorage = (global as any).AsyncStorage || require('@react-native-async-storage/async-storage').default;
    const raw = await AsyncStorage.getItem('app_settings');
    cache = raw ? { ...defaultSettings, ...JSON.parse(raw) } : { ...defaultSettings };
  } catch {
    cache = { ...defaultSettings };
  }
  return cache!;
}

export async function saveSettings(s: AppSettings): Promise<void> {
  cache = s;
  try {
    const AsyncStorage = (global as any).AsyncStorage || require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.setItem('app_settings', JSON.stringify(s));
  } catch {}
}
