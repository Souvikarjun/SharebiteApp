import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, FormInput, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';

export default function ProfileTab() {
  const { token, user, logout, refreshSession } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [city, setCity] = useState(user?.city ?? '');

  useEffect(() => {
    setName(user?.name ?? '');
    setPhoneNumber(user?.phoneNumber ?? '');
    setAddress(user?.address ?? '');
    setCity(user?.city ?? '');
  }, [user?.id, user?.name, user?.phoneNumber, user?.address, user?.city]);

  return (
    <AppScreen title="Profile">
      {!user ? <EmptyState title="No active session" description="Log in again to manage your account." /> : null}
      {user ? (
        <>
          <SectionCard title={user.name} subtitle={`${user.role} • ${user.email}`}>
            <View style={styles.statusRow}>
              <View style={[styles.badge, user.isVerified ? styles.badgeVerified : styles.badgePending]}><Text style={[styles.badgeText, user.isVerified ? styles.badgeTextVerified : styles.badgeTextPending]}>{user.isVerified ? 'Verified' : 'Pending verification'}</Text></View>
            </View>
          </SectionCard>
          <SectionCard title="Update details">
            <FormInput label="Name" value={name} onChangeText={setName} />
            <FormInput label="Phone number" value={phoneNumber} onChangeText={setPhoneNumber} keyboardType="phone-pad" />
            <FormInput label="Address" value={address} onChangeText={setAddress} multiline />
            <FormInput label="City" value={city} onChangeText={setCity} />
            <Pressable style={styles.primaryAction} onPress={async () => { try { await api.patch('/auth/me', { name, phoneNumber, address, city }, token); await refreshSession(); Alert.alert('Saved'); } catch (error) { Alert.alert('Save failed', error instanceof Error ? error.message : 'Unable to update profile.'); } }}><Text style={styles.primaryActionText}>Save profile</Text></Pressable>
          </SectionCard>
        </>
      ) : null}
      <Pressable style={styles.logoutAction} onPress={() => void logout()}><Text style={styles.logoutActionText}>Log out</Text></Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  badgeVerified: { backgroundColor: '#E6F5EA' },
  badgePending: { backgroundColor: '#FFF2E5' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  badgeTextVerified: { color: '#1F6B3A' },
  badgeTextPending: { color: '#A85A1A' },
  primaryAction: { alignItems: 'center', backgroundColor: '#D75A2E', borderRadius: 16, paddingVertical: 14 },
  primaryActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
  logoutAction: { alignItems: 'center', backgroundColor: '#201714', borderRadius: 16, marginBottom: 24, paddingVertical: 14 },
  logoutActionText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
});
