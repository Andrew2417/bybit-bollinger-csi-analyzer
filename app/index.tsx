import { View, Text, Button, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';

export default function Home() {
  const router = useRouter();
  const [items] = useState([{ symbol: 'BTCUSDT', direction: 'WAIT' }]);

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Dashboard</Text>
      <Button title="Settings" onPress={() => router.push('/settings')} />
      <Text>Market Scanner (placeholder)</Text>
      <FlatList data={items} keyExtractor={(i) => i.symbol} renderItem={({ item }) => (
        <View style={{ padding: 8, borderBottomWidth: 1, borderColor: '#333' }}>
          <Text>{item.symbol} — {item.direction}</Text>
        </View>
      )} />
    </View>
  );
}
