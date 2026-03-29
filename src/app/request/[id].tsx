import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, FormInput, LoadingView, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { PickupRequest } from '@/types/sharebite';

export default function RequestDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const [request, setRequest] = useState<PickupRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [deliveryProofUrl, setDeliveryProofUrl] = useState('');

  const load = async () => {
    if (!params.id || !token) return;
    setLoading(true);
    setRequest(await api.get<PickupRequest>(`/requests/${params.id}/detail`, token));
    setLoading(false);
  };

  useEffect(() => { void load(); }, [params.id, token]);
  if (loading) return <LoadingView label="Loading mission..." />;
  if (!request) return <EmptyState title="Mission unavailable" description="This request could not be found." />;

  return (
    <AppScreen title={request.donation?.title ?? 'Mission detail'} description={`${request.status} • Step ${request.step ?? 1}`}>
      <SectionCard title="Mission summary">
        <View style={styles.metaBlock}>
          <Text style={styles.meta}>Donor: {request.donation?.donor?.name ?? 'Unknown donor'}</Text>
          <Text style={styles.meta}>NGO: {request.ngo?.name ?? 'Unknown NGO'}</Text>
          <Text style={styles.meta}>Rider: {request.rider?.name ?? 'Unassigned'}</Text>
        </View>
        {request.message ? <Text style={styles.copy}>{request.message}</Text> : null}
        {request.handoverPin && (user?.role === 'DONOR' || user?.role === 'ADMIN') ? <Text style={styles.pin}>Handover PIN: {request.handoverPin}</Text> : null}
      </SectionCard>
      {(user?.role === 'DONOR' || user?.role === 'ADMIN') && request.status === 'PENDING' ? <SectionCard title="Donor action"><Pressable style={styles.primaryAction} onPress={async () => { await api.patch(`/requests/${request.id}`, { status: 'APPROVED' }, token); await load(); }}><Text style={styles.primaryActionText}>Approve request</Text></Pressable></SectionCard> : null}
      {user?.role === 'NGO' && request.status === 'APPROVED' ? <SectionCard title="NGO handover verification"><FormInput label="Handover PIN" value={pin} onChangeText={setPin} keyboardType="number-pad" /><FormInput label="Delivery image URL" value={deliveryProofUrl} onChangeText={setDeliveryProofUrl} /><Pressable style={styles.primaryAction} onPress={async () => { try { await api.post(`/requests/${request.id}/verify`, { pin, deliveryImageUrl: deliveryProofUrl || undefined }, token); await load(); } catch (error) { Alert.alert('Verification failed', error instanceof Error ? error.message : 'Unable to verify handover.'); } }}><Text style={styles.primaryActionText}>Verify handover</Text></Pressable></SectionCard> : null}
      {user?.role === 'RIDER' && request.status === 'ASSIGNED' ? <SectionCard title="Rider pickup"><FormInput label="Handover PIN" value={pin} onChangeText={setPin} keyboardType="number-pad" /><Pressable style={styles.primaryAction} onPress={async () => { try { await api.patch(`/requests/${request.id}/handover`, { pin }, token); await load(); } catch (error) { Alert.alert('Handover failed', error instanceof Error ? error.message : 'Unable to complete handover.'); } }}><Text style={styles.primaryActionText}>Confirm pickup</Text></Pressable></SectionCard> : null}
      {user?.role === 'RIDER' && request.status === 'ON_THE_WAY' ? <SectionCard title="Rider delivery"><FormInput label="Delivery proof URL" value={deliveryProofUrl} onChangeText={setDeliveryProofUrl} /><Pressable style={styles.primaryAction} onPress={async () => { try { await api.patch(`/requests/${request.id}/deliver`, { deliveryProofUrl }, token); await load(); } catch (error) { Alert.alert('Delivery failed', error instanceof Error ? error.message : 'Unable to mark delivery complete.'); } }}><Text style={styles.primaryActionText}>Mark delivered</Text></Pressable></SectionCard> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  metaBlock: { gap: 6 },
  meta: { color: '#6C635D', fontSize: 13 },
  copy: { color: '#4F4540', fontSize: 14, lineHeight: 20 },
  pin: { color: '#7C341D', fontSize: 18, fontWeight: '800' },
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
});
