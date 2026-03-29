import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, FormInput, RoleSelector, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import type { UserRole } from '@/types/sharebite';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('DONOR');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing details', 'Enter your email and password to continue.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password, role });
      router.replace('/(tabs)/home');
    } catch (error) {
      Alert.alert('Login failed', error instanceof Error ? error.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Sharebite Mobile</Text>
        <Text style={styles.title}>Zero Waste. Unlimited Hope.</Text>
        <Text style={styles.subtitle}>Sign in to the mobile rescue network with the same roles as the Sharebite platform.</Text>
      </View>
      <SectionCard title="Sign in" subtitle="Android-first access to donor, NGO, rider, and admin workflows.">
        <RoleSelector value={role} onChange={setRole} />
        <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <FormInput label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <Pressable style={styles.primaryAction} onPress={() => void handleLogin()} disabled={submitting}>
          <Text style={styles.primaryActionText}>{submitting ? 'Signing in...' : 'Sign in'}</Text>
        </Pressable>
        <Link href="/register" style={styles.link}>Create a new account</Link>
      </SectionCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 8, marginBottom: 8 },
  eyebrow: { color: '#D75A2E', fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: '#201714', fontSize: 31, fontWeight: '800' },
  subtitle: { color: '#6C635D', fontSize: 15, lineHeight: 22 },
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, marginTop: 4, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
  link: { color: '#7C341D', fontSize: 14, fontWeight: '700', textAlign: 'center' },
});
