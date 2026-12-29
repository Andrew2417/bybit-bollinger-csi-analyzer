import { View, Text, Button, FlatList, StyleSheet } from 'react-native';
import { Card, ListItem } from 'react-native-paper';
import { useRouter } from 'expo-router';

export default function ScannerScreen() {
  const router = useRouter();
  const items = [
    { symbol: 'BTCUSDT', direction: 'WAIT', price: 65432, turnover: 1200000000 },
    { symbol: 'ETHUSDT', direction: 'WAIT', price: 3456, turnover: 800000000 },
    { symbol: 'SOLUSDT', direction: 'WAIT', price: 145, turnover: 400000000 },
  ];

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Title title="Market Scanner" />
        <Card.Content>
          <Text>Top pairs by turnover (live data placeholder)</Text>
          <FlatList
            data={items}
            keyExtractor={(i) => i.symbol}
            renderItem={({ item }) => (
              <ListItem
                title={`${item.symbol} — ${item.direction}`}
                description={`$${item.price.toLocaleString()} | Vol $${(item.turnover / 1e6).toFixed(0)}M`}
                right={(props) => (
                  <Button {...props} size="small" onPress={() => router.push(`/scanner/${item.symbol}`)}>Analyze</Button>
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
