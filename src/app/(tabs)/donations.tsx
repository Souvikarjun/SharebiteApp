import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, LoadingView, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { Donation } from '@/types/sharebite';

export default function DonationsTab() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [donations, setDonations] = useState<Donation[]>([]);

  const load = async () => {
    if (!token || !user) return;
    setLoading(true);
    setDonations(await api.get<Donation[]>(user.role === 'DONOR' ? '/donations' : user.role === 'RIDER' ? '/donations?status=APPROVED' : '/donations?status=AVAILABLE', token));
    setLoading(false);
  };

  useEffect(() => { void load(); }, [token, user?.role]);

  if (loading) return <LoadingView label="Loading donations..." />;

  return (
    <AppScreen title={user?.role === 'NGO' ? 'Browse food' : user?.role === 'RIDER' ? 'Approved drops' : 'Donations'} onRefresh={load}>
      {user?.role === 'DONOR' ? <Pressable style={styles.primaryAction} onPress={() => router.push('/donation/new')}><Text style={styles.primaryActionText}>Create donation</Text></Pressable> : null}
      {donations.length === 0 ? <EmptyState title="No donations here yet" description="Create or refresh to load current rescue inventory." /> : null}
      {donations.map((donation) => (
        <SectionCard key={donation.id} title={donation.title} subtitle={`${donation.city} • ${donation.status}`}>
          <View style={styles.metaRow}><Text style={styles.metaText}>Qty: {donation.quantity}</Text><Text style={styles.metaText}>Weight: {donation.weight ?? 0} kg</Text></View>
          <Text style={styles.copy}>{donation.description || 'No description added.'}</Text>
          <Pressable style={styles.secondaryAction} onPress={() => router.push(`/donation/${donation.id}`)}><Text style={styles.secondaryActionText}>Open details</Text></Pressable>
          {user?.role === 'NGO' ? <Pressable style={styles.primaryAction} onPress={async () => { try { await api.post('/requests', { donationId: donation.id, message: 'Requested from Sharebite mobile.' }, token); Alert.alert('Request sent'); await load(); } catch (error) { Alert.alert('Request failed', error instanceof Error ? error.message : 'Unable to request donation.'); } }}><Text style={styles.primaryActionText}>Request pickup</Text></Pressable> : null}
        </SectionCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
  secondaryAction: { alignItems: 'center', borderColor: '#E9C4AE', borderRadius: 14, borderWidth: 1, marginTop: 12, paddingVertical: 12 },
  secondaryActionText: { color: '#7C341D', fontSize: 14, fontWeight: '700' },
  metaRow: { flexDirection: 'row', gap: 14 },
  metaText: { color: '#7C341D', fontSize: 13, fontWeight: '600' },
  copy: { color: '#4F4540', fontSize: 14, lineHeight: 20 },
});
