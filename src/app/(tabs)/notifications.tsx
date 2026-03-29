import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, LoadingView, SectionCard } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { NotificationItem } from '@/types/sharebite';

export default function NotificationsTab() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const load = async () => {
    if (!token) return;
    setLoading(true);
    setNotifications(await api.get<NotificationItem[]>('/notifications', token));
    setLoading(false);
  };

  useEffect(() => { void load(); }, [token]);
  if (loading) return <LoadingView label="Loading alerts..." />;

  return (
    <AppScreen title="Alerts" onRefresh={load}>
      <Pressable style={styles.action} onPress={async () => { try { await api.patch('/notifications', {}, token); await load(); } catch (error) { Alert.alert('Update failed', error instanceof Error ? error.message : 'Unable to update notifications.'); } }}><Text style={styles.actionText}>Mark all as read</Text></Pressable>
      {notifications.length === 0 ? <EmptyState title="Inbox clear" description="You have no recent alerts." /> : null}
      {notifications.map((item) => (
        <SectionCard key={item.id} title={item.title} subtitle={`${item.type} • ${new Date(item.createdAt).toLocaleString()}`}>
          <View style={[styles.dot, item.isRead ? styles.dotRead : styles.dotUnread]} />
          <Text style={styles.copy}>{item.message}</Text>
        </SectionCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#201714', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12 },
  actionText: { color: '#FFF9F4', fontSize: 14, fontWeight: '700' },
  copy: { color: '#4F4540', fontSize: 14, lineHeight: 20 },
  dot: { borderRadius: 999, height: 10, width: 10 },
  dotUnread: { backgroundColor: '#D75A2E' },
  dotRead: { backgroundColor: '#D6C8BE' },
});
