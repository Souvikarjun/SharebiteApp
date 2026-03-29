import { Tabs } from 'expo-router';
import React from 'react';

import { useAuth } from '@/hooks/use-auth';

export default function AppTabsLayout() {
  const { user } = useAuth();
  const role = user?.role ?? 'DONOR';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#D75A2E',
        tabBarInactiveTintColor: '#6C635D',
        tabBarStyle: { height: 70, paddingBottom: 10, paddingTop: 8 },
      }}>
      <Tabs.Screen name="home" options={{ title: role === 'ADMIN' ? 'Overview' : role === 'RIDER' ? 'Hub' : 'Home' }} />
      <Tabs.Screen name="donations" options={{ title: role === 'NGO' ? 'Browse' : role === 'RIDER' ? 'Bounties' : 'Donations' }} />
      <Tabs.Screen name="requests" options={{ title: role === 'RIDER' ? 'Missions' : role === 'ADMIN' ? 'Ops' : 'Requests' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Alerts' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
