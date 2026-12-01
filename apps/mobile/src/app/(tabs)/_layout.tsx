import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { registerForPushNotifications } from '@/features/notifications/registerPush';
import { useUserId } from '@/stores/session';

const icon = (emoji: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
  };

export default function TabsLayout() {
  const userId = useUserId();

  // Register this device for partner notifications once paired and signed in.
  useEffect(() => {
    if (userId) {
      registerForPushNotifications(userId).catch((error: unknown) =>
        console.warn('Push registration failed', error),
      );
    }
  }, [userId]);

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#8B5A2B' }}>
      <Tabs.Screen name="index" options={{ title: 'Feed', tabBarIcon: icon('🍫') }} />
      <Tabs.Screen name="log" options={{ title: 'Log', tabBarIcon: icon('✍️') }} />
      <Tabs.Screen name="bakery" options={{ title: 'Bakery', tabBarIcon: icon('🧁') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('💛') }} />
    </Tabs>
  );
}
