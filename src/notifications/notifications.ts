export interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
}

export async function sendLocalNotification(payload: NotificationPayload) {
  // Placeholder: integrate expo-notifications in UI layer
  console.log('NOTIFY', payload.title, payload.body);
  return true;
}
