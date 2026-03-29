import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';

import { AppTheme } from '@/constants/colors';
import { AuthProvider } from '@/providers/auth-provider';

export default function RootLayout() {
  return (
    <ThemeProvider value={AppTheme}>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="donation/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="donation/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="request/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AuthProvider>
    </ThemeProvider>
  );
}
