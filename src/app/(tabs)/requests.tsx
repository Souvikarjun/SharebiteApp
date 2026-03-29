import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, LoadingView, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { PickupRequest } from '@/types/sharebite';

export default function RequestsTab() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<PickupRequest[]>([]);

  const load = async () => {
    if (!token || !user) return;
    setLoading(true);
    setRequests(await api.get<PickupRequest[]>(user.role === 'ADMIN' ? '/admin/requests' : '/requests', token));
    setLoading(false);
  };

  useEffect(() => { void load(); }, [token, user?.role]);

  if (loading) return <LoadingView label="Loading requests..." />;

  return (
    <AppScreen title={user?.role === 'RIDER' ? 'Mission queue' : 'Pickup requests'} onRefresh={load}>
      {requests.length === 0 ? <EmptyState title="No requests yet" description="Once backend activity starts moving, requests will appear here." /> : null}
      {requests.map((request) => (
        <SectionCard key={request.id} title={request.donation?.title ?? 'Pickup request'} subtitle={`${request.status} • Step ${request.step ?? 1}`}>
          <View style={styles.metaBlock}>
            <Text style={styles.metaText}>NGO: {request.ngo?.name ?? 'Unknown NGO'}</Text>
            <Text style={styles.metaText}>Donor: {request.donation?.donor?.name ?? 'Unknown donor'}</Text>
            {request.rider?.name ? <Text style={styles.metaText}>Rider: {request.rider.name}</Text> : null}
          </View>
          {request.message ? <Text style={styles.copy}>{request.message}</Text> : null}
          <Pressable style={styles.secondaryAction} onPress={() => router.push(`/request/${request.id}`)}><Text style={styles.secondaryActionText}>Open mission details</Text></Pressable>
          {user?.role === 'DONOR' && request.status === 'PENDING' ? (
            <View style={styles.actionRow}>
              <Pressable style={styles.primaryAction} onPress={async () => { await api.patch(`/requests/${request.id}`, { status: 'APPROVED' }, token); await load(); }}><Text style={styles.primaryActionText}>Approve</Text></Pressable>
              <Pressable style={styles.warningAction} onPress={async () => { await api.patch(`/requests/${request.id}`, { status: 'REJECTED' }, token); await load(); }}><Text style={styles.warningActionText}>Reject</Text></Pressable>
            </View>
          ) : null}
          {user?.role === 'RIDER' && request.status === 'APPROVED' && !request.riderId ? <Pressable style={styles.primaryAction} onPress={async () => { try { await api.patch(`/requests/${request.id}/assign`, {}, token); await load(); } catch (error) { Alert.alert('Claim failed', error instanceof Error ? error.message : 'Unable to claim request.'); } }}><Text style={styles.primaryActionText}>Claim bounty</Text></Pressable> : null}
        </SectionCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  metaBlock: { gap: 4 },
  metaText: { color: '#6C635D', fontSize: 13 },
  copy: { color: '#4F4540', fontSize: 14, lineHeight: 20 },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 14, flex: 1, paddingVertical: 12 },
  primaryActionText: { color: '#FFF9F4', fontSize: 14, fontWeight: '700' },
  warningAction: { alignItems: 'center', backgroundColor: '#FFF1EB', borderColor: '#E7A384', borderRadius: 14, borderWidth: 1, flex: 1, paddingVertical: 12 },
  warningActionText: { color: '#B64016', fontSize: 14, fontWeight: '700' },
  secondaryAction: { alignItems: 'center', borderColor: '#E9C4AE', borderRadius: 14, borderWidth: 1, marginTop: 12, paddingVertical: 12 },
  secondaryActionText: { color: '#7C341D', fontSize: 14, fontWeight: '700' },
});
