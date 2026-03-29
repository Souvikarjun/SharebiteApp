import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, FormInput, RoleSelector, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import type { RegisterPayload, UserRole } from '@/types/sharebite';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState<RegisterPayload>({ email: '', password: '', name: '', role: 'DONOR', phoneNumber: '', address: '', city: '', donorType: '' });
  const [submitting, setSubmitting] = useState(false);

  const updateField = <K extends keyof RegisterPayload>(field: K, value: RegisterPayload[K]) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async () => {
    if (!form.email || !form.password || !form.name) {
      Alert.alert('Missing details', 'Name, email, and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      Alert.alert('Account created', 'You can now sign in.');
      router.replace('/login');
    } catch (error) {
      Alert.alert('Registration failed', error instanceof Error ? error.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Join Sharebite</Text>
        <Text style={styles.title}>Create a mobile-ready account.</Text>
      </View>
      <SectionCard title="Registration">
        <RoleSelector value={form.role as UserRole} onChange={(role) => updateField('role', role)} />
        <FormInput label="Full name" value={form.name} onChangeText={(value) => updateField('name', value)} />
        <FormInput label="Email" value={form.email} onChangeText={(value) => updateField('email', value)} keyboardType="email-address" autoCapitalize="none" />
        <FormInput label="Password" value={form.password} onChangeText={(value) => updateField('password', value)} secureTextEntry />
        <FormInput label="Phone number" value={form.phoneNumber ?? ''} onChangeText={(value) => updateField('phoneNumber', value)} keyboardType="phone-pad" />
        <FormInput label="Address" value={form.address ?? ''} onChangeText={(value) => updateField('address', value)} multiline />
        <FormInput label="City" value={form.city ?? ''} onChangeText={(value) => updateField('city', value)} />
        {form.role === 'DONOR' ? <FormInput label="Donor type" value={form.donorType ?? ''} onChangeText={(value) => updateField('donorType', value)} /> : null}
        <Pressable style={styles.primaryAction} onPress={() => void submit()} disabled={submitting}>
          <Text style={styles.primaryActionText}>{submitting ? 'Creating account...' : 'Create account'}</Text>
        </Pressable>
        <Link href="/login" style={styles.link}>Already have an account? Sign in</Link>
      </SectionCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 8, marginBottom: 8 },
  eyebrow: { color: '#D75A2E', fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: '#201714', fontSize: 30, fontWeight: '800' },
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, marginTop: 4, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
  link: { color: '#7C341D', fontSize: 14, fontWeight: '700', textAlign: 'center' },
});
