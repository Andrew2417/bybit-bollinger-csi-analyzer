export interface BybitTicker {
  symbol: string;
  price: string;
  timestamp: string;
}

export interface BybitKline {
  start: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  turnover: string;
}

type TickerCallback = (ticker: BybitTicker) => void;
type KlineCallback = (kline: BybitKline) => void;

export class BybitWebSocket {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private tickerCb: TickerCallback | null = null;
  private klineCb: KlineCallback | null = null;
  private reconnecting = false;
  private url = 'wss://stream.bybit.com/v5/public/linear';

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) return;
    if (this.reconnecting) return;
    this.reconnecting = true;
    try {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = () => {
        this.reconnecting = false;
        this.subscribeTickers();
      };
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.topic === 'tickers' && data.data && this.tickerCb) {
            const d = data.data[0];
            this.tickerCb({ symbol: d.symbol, price: d.lastPrice, timestamp: d.timestamp });
          }
          if (data.topic === 'kline' && data.data && this.klineCb) {
            const d = data.data[0];
            this.klineCb({ start: d.start, open: d.open, high: d.high, low: d.low, close: d.close, volume: d.volume, turnover: d.turnover });
          }
        } catch {}
      };
      this.ws.onerror = () => { this.reconnect(); };
      this.ws.onclose = () => { this.reconnect(); };
    } catch {
      this.reconnect();
    }
  }

  private subscribeTickers() {
    if (!this.ws) return;
    const sub = JSON.stringify({
      op: 'subscribe',
      args: ['tickers.BTCUSDT'],
    });
    this.ws.send(sub);
  }

  subscribeKline(symbol: string, interval: string) {
    if (!this.ws) return;
    const sub = JSON.stringify({
      op: 'subscribe',
      args: [`kline.${interval}.${symbol}`],
    });
    this.ws.send(sub);
  }

  onTicker(cb: TickerCallback) { this.tickerCb = cb; }
  onKline(cb: KlineCallback) { this.klineCb = cb; }

  private reconnect() {
    this.reconnecting = true;
    this.ws = null;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.reconnecting = false;
      this.connect();
    }, 5000);
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) { this.ws.close(); this.ws = null; }
  }
}

export const wsClient = new BybitWebSocket();
