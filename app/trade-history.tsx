import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Card, ListItem } from 'react-native-paper';
import { useState } from 'react';

export default function TradeHistoryScreen() {
  const [items] = useState([
    { symbol: 'BTCUSDT', side: 'LONG', pnl: 12.5, fees: 0.16, reason: 'SL', time: '10:30' },
    { symbol: 'ETHUSDT', side: 'SHORT', pnl: -5.2, fees: 0.12, reason: 'TIME', time: '09:15' },
  ]);

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Title title="Trade History" />
        <Card.Content>
          <FlatList
            data={items}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <ListItem
                title={`${item.symbol} ${item.side}`}
                description={`PnL ${item.pnl.toFixed(2)} | ${item.reason} | ${item.time}`}
                left={(props) => (
                  <ListItem.Icon {...props} icon={item.pnl >= 0 ? 'trending-up' : 'trending-down'} />
                )}
              />
            )}
          />
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  card: { marginBottom: 12 },
});
