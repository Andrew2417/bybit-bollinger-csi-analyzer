import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useState } from 'react';
import { Card, ListItem } from 'react-native-paper';
import { runBacktest } from '../src/backtest/backtester';
import { Candle } from '../src/types';

export default function BacktestScreen() {
  const [res, setRes] = useState<any>(null);

  const candles: Candle[] = [];
  let price = 100;
  for (let i = 0; i < 400; i++) {
    const drift = (i % 7 === 0) ? 2 : -0.3;
    const open = price;
    const close = price + drift;
    candles.push({ time: 1700000000 + i * 60, open, high: close + 0.5, low: open - 0.5, close, volume: 1000 });
    price = close;
  }

  const run = () => {
    const r = runBacktest(candles, {
      initialCapital: 150, leverage: 5, riskPerTrade: 0.02, commission: 0.00055,
      slippage: 0.0005, stopLossPct: 0.004, exitAfterBars: 3,
    });
    setRes(r);
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Title title="Backtest" />
        <Card.Content>
          <Text onPress={run} style={styles.link}>Run backtest</Text>
          {res && (
            <>
              <Text>Final Capital: {res.finalCapital.toFixed(2)} USDT</Text>
              <Text>Return: {res.returnPct.toFixed(2)}%</Text>
              <Text>Trades: {res.totalTrades} | Win Rate: {res.winRate.toFixed(1)}%</Text>
              <Text>Max DD: {res.maxDrawdown.toFixed(2)}%</Text>
              <Text>Fees: {res.fees.toFixed(4)} | Funding: {res.funding.toFixed(4)}</Text>
            </>
          )}
        </Card.Content>
      </Card>
      <FlatList
        data={res?.trades ?? []}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <ListItem
            title={`${item.direction} ${item.exitReason}`}
            description={`PnL ${item.pnl.toFixed(2)} | Fees ${item.fees.toFixed(4)}`}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  card: { marginBottom: 12 },
  link: { color: '#007aff', marginVertical: 8 },
});
