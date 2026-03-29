import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, FormInput, LoadingView, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { Donation } from '@/types/sharebite';

export default function DonationDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestMessage, setRequestMessage] = useState('Requested via Sharebite mobile.');

  const load = async () => {
    if (!params.id || !token) return;
    setLoading(true);
    setDonation(await api.get<Donation>(`/donations/${params.id}`, token));
    setLoading(false);
  };

  useEffect(() => { void load(); }, [params.id, token]);
  if (loading) return <LoadingView label="Loading donation..." />;
  if (!donation) return <EmptyState title="Donation unavailable" description="This donation could not be found." />;

  return (
    <AppScreen title={donation.title} description={`${donation.city} • ${donation.status}`}>
      <SectionCard title="Donation info" subtitle={`${donation.category.replaceAll('_', ' ')} • Qty ${donation.quantity}`}>
        <Text style={styles.copy}>{donation.description || 'No description provided.'}</Text>
        <View style={styles.metaBlock}>
          <Text style={styles.meta}>Pickup location: {donation.pickupLocation}</Text>
          <Text style={styles.meta}>Expiry: {new Date(donation.expiryTime).toLocaleString()}</Text>
          <Text style={styles.meta}>Donor: {donation.donor?.name ?? 'Unknown donor'}</Text>
        </View>
      </SectionCard>
      {user?.role === 'NGO' && donation.status === 'AVAILABLE' ? (
        <SectionCard title="Request this donation">
          <FormInput label="Message to donor" value={requestMessage} onChangeText={setRequestMessage} multiline />
          <Pressable style={styles.primaryAction} onPress={async () => { try { await api.post('/requests', { donationId: donation.id, message: requestMessage }, token); Alert.alert('Request sent'); await load(); } catch (error) { Alert.alert('Request failed', error instanceof Error ? error.message : 'Unable to create request.'); } }}><Text style={styles.primaryActionText}>Request pickup</Text></Pressable>
        </SectionCard>
      ) : null}
      {(user?.role === 'DONOR' || user?.role === 'ADMIN') ? (
        <SectionCard title="Manage status">
          <View style={styles.actionColumn}>
            {['AVAILABLE', 'APPROVED', 'COLLECTED'].map((status) => (
              <Pressable key={status} style={styles.secondaryAction} onPress={async () => { try { await api.patch(`/donations/${donation.id}`, { status }, token); await load(); } catch (error) { Alert.alert('Update failed', error instanceof Error ? error.message : 'Unable to update donation.'); } }}><Text style={styles.secondaryActionText}>Mark {status.toLowerCase()}</Text></Pressable>
            ))}
          </View>
        </SectionCard>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  copy: { color: '#4F4540', fontSize: 14, lineHeight: 20 },
  metaBlock: { gap: 6 },
  meta: { color: '#6C635D', fontSize: 13 },
  actionColumn: { gap: 10 },
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
  secondaryAction: { alignItems: 'center', borderColor: '#E9C4AE', borderRadius: 14, borderWidth: 1, paddingVertical: 12 },
  secondaryActionText: { color: '#7C341D', fontSize: 14, fontWeight: '700' },
});
