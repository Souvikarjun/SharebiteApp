import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { AppScreen, FormInput, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { DonationPayload } from '@/types/sharebite';

const initialForm: DonationPayload = {
  title: '',
  description: '',
  quantity: 1,
  category: 'COOKED_FOOD',
  expiryTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
  pickupStartTime: new Date().toISOString(),
  pickupEndTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  pickupLocation: '',
  city: '',
  weight: 0,
};

export default function NewDonationScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [form, setForm] = useState<DonationPayload>(initialForm);

  const updateField = <K extends keyof DonationPayload>(field: K, value: DonationPayload[K]) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <AppScreen title="Create donation" description="A mobile-optimized version of the Sharebite donation flow.">
      <SectionCard title="Donation details">
        <FormInput label="Title" value={form.title} onChangeText={(value) => updateField('title', value)} />
        <FormInput label="Description" value={form.description ?? ''} onChangeText={(value) => updateField('description', value)} multiline />
        <FormInput label="Quantity" value={String(form.quantity)} onChangeText={(value) => updateField('quantity', Number(value) || 0)} keyboardType="number-pad" />
        <FormInput label="Category" value={form.category} onChangeText={(value) => updateField('category', value as DonationPayload['category'])} />
        <FormInput label="Pickup location" value={form.pickupLocation} onChangeText={(value) => updateField('pickupLocation', value)} />
        <FormInput label="City" value={form.city} onChangeText={(value) => updateField('city', value)} />
        <FormInput label="Weight (kg)" value={String(form.weight ?? 0)} onChangeText={(value) => updateField('weight', Number(value) || 0)} keyboardType="decimal-pad" />
        <FormInput label="Expiry time (ISO)" value={form.expiryTime} onChangeText={(value) => updateField('expiryTime', value)} />
        <FormInput label="Pickup start (ISO)" value={form.pickupStartTime} onChangeText={(value) => updateField('pickupStartTime', value)} />
        <FormInput label="Pickup end (ISO)" value={form.pickupEndTime} onChangeText={(value) => updateField('pickupEndTime', value)} />
        <Pressable style={styles.primaryAction} onPress={async () => { try { await api.post('/donations', form, token); Alert.alert('Donation created'); router.replace('/(tabs)/donations'); } catch (error) { Alert.alert('Creation failed', error instanceof Error ? error.message : 'Unable to create donation.'); } }}><Text style={styles.primaryActionText}>Publish donation</Text></Pressable>
      </SectionCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
});
