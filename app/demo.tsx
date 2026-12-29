import { View, Text, Button, Switch, StyleSheet } from 'react-native';
import { Card } from 'react-native-paper';
import { useState } from 'react';

export default function DemoTradingScreen() {
  const [enabled, setEnabled] = useState(false);
  const [positions, setPositions] = useState<{ symbol: string; side: string; qty: number }[]>([]);

  const openLong = () => {
    setPositions([...positions, { symbol: 'BTCUSDT', side: 'LONG', qty: 0.001 }]);
  };
  const closeAll = () => setPositions([]);

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Title title="Demo Trading" />
        <Card.Content>
          <Text>Demo mode: {enabled ? 'ON' : 'OFF'}</Text>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            disabled={!enabled}
            trackColor={{ false: '#757575', true: '#007aff' }}
            thumbColor={enabled ? '#007aff' : '#f4f4f4'}
            ios_backgroundColor="#3e3e3e"
          />
          <Button title="Open LONG BTCUSDT" onPress={openLong} disabled={!enabled} />
          <Button title="Close All" onPress={closeAll} disabled={!enabled || positions.length === 0} />
          <Text>Positions: {positions.length}</Text>
          {positions.map((p, i) => (
            <Text key={i}>{p.symbol} {p.side} qty {p.qty}</Text>
          ))}
          <Text variant="bodySmall">Real trading is disabled.</Text>
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  card: { marginBottom: 12 },
});
