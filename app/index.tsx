import { View, Text, Button } from 'react-native';
import { useRouter } from 'expo-router';

export default function Home() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
      <Text>Bybit Bollinger CSI Analyzer</Text>
      <Button title="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}
