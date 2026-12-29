import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { TextInput, Button, Text, Card } from 'react-native-paper';

export default function SettingsScreen() {
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [maxOrderValue, setMaxOrderValue] = useState('100');
  const [maxOpenOrders, setMaxOpenOrders] = useState('3');
  const [riskPerTrade, setRiskPerTrade] = useState('2');
  const [avgHoldBars, setAvgHoldBars] = useState('3');
  const [leverage, setLeverage] = useState('5');

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card>
        <Card.Title title="Bybit API" />
        <Card.Content>
          <TextInput label="API Key" value={apiKey} onChangeText={setApiKey} secureTextEntry />
          <TextInput label="API Secret" value={apiSecret} onChangeText={setApiSecret} secureTextEntry />
        </Card.Content>
      </Card>
      <Card>
        <Card.Title title="Trading Settings" />
        <Card.Content>
          <TextInput label="Max Order Value (USDT)" value={maxOrderValue} onChangeText={setMaxOrderValue} keyboardType="numeric" />
          <TextInput label="Max Open Orders" value={maxOpenOrders} onChangeText={setMaxOpenOrders} keyboardType="numeric" />
          <TextInput label="Risk per Trade (%)" value={riskPerTrade} onChangeText={setRiskPerTrade} keyboardType="numeric" />
          <TextInput label="Avg Hold Bars" value={avgHoldBars} onChangeText={setAvgHoldBars} keyboardType="numeric" />
          <TextInput label="Leverage (x)" value={leverage} onChangeText={setLeverage} keyboardType="numeric" />
        </Card.Content>
      </Card>
      <Button mode="contained" onPress={() => {}}>Save</Button>
      <Text variant="bodySmall">Keys are stored locally; never commit to GitHub.</Text>
    </ScrollView>
  );
}
