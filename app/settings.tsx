import React, { useState, useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { TextInput, Button, Text, Card } from 'react-native-paper';
import { loadSettings, saveSettings, AppSettings } from '../src/storage/settings';

export default function SettingsScreen() {
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => { loadSettings().then(setSettings); }, []);

  if (!settings) return null;

  const update = (patch: Partial<AppSettings>) => setSettings({ ...settings, ...patch });

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card>
        <Card.Title title="Bybit API" />
        <Card.Content>
          <TextInput label="API Key" value={settings.apiKey} onChangeText={(v) => update({ apiKey: v })} secureTextEntry />
          <TextInput label="API Secret" value={settings.apiSecret} onChangeText={(v) => update({ apiSecret: v })} secureTextEntry />
        </Card.Content>
      </Card>
      <Card>
        <Card.Title title="Trading Settings" />
        <Card.Content>
          <TextInput label="Max Order Value (USDT)" value={String(settings.maxOrderValue)} onChangeText={(v) => update({ maxOrderValue: Number(v) || 0 })} keyboardType="numeric" />
          <TextInput label="Max Open Orders" value={String(settings.maxOpenOrders)} onChangeText={(v) => update({ maxOpenOrders: Number(v) || 0 })} keyboardType="numeric" />
          <TextInput label="Risk per Trade (%)" value={String((settings.riskPerTrade ?? 0.02) * 100)} onChangeText={(v) => update({ riskPerTrade: Number(v) / 100 || 0.02 })} keyboardType="numeric" />
          <TextInput label="Avg Hold Bars" value={String(settings.avgHoldBars)} onChangeText={(v) => update({ avgHoldBars: Number(v) || 0 })} keyboardType="numeric" />
          <TextInput label="Leverage (x)" value={String(settings.leverage)} onChangeText={(v) => update({ leverage: Number(v) || 0 })} keyboardType="numeric" />
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={() => saveSettings(settings)}>Save</Button>
      <Text variant="bodySmall">Keys are stored locally; never commit to GitHub.</Text>
    </ScrollView>
  );
}
