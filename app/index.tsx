import { View, Text, Button, FlatList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function Home() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dashboard</Text>
      <Button title="Market Scanner" onPress={() => router.push('/scanner')} />
      <Button title="Backtest" onPress={() => router.push('/backtest')} />
      <Button title="Trade History" onPress={() => router.push('/trade-history')} />
      <Button title="Demo Trading" onPress={() => router.push('/demo')} />
      <Button title="Chart" onPress={() => router.push('/chart')} />
      <Button title="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
});
