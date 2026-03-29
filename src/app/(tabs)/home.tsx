import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, EmptyState, LoadingView, SectionCard, StatTile } from '@/components/sharebite-ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { AdminStats, Donation, LeaderboardEntry, NgoStats, PickupRequest } from '@/types/sharebite';

export default function HomeTab() {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [ngoStats, setNgoStats] = useState<NgoStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [riderRequests, setRiderRequests] = useState<PickupRequest[]>([]);

  const load = async () => {
    if (!token || !user) return;
    setLoading(true);
    setError(null);

    try {
      if (user.role === 'ADMIN') {
        const [stats, board] = await Promise.all([api.get<AdminStats>('/admin/stats', token), api.get<LeaderboardEntry[]>('/leaderboard', token)]);
        setAdminStats(stats);
        setLeaderboard(board);
      } else if (user.role === 'NGO') {
        const [stats, board] = await Promise.all([api.get<NgoStats>('/ngo/stats', token), api.get<LeaderboardEntry[]>('/leaderboard', token)]);
        setNgoStats(stats);
        setLeaderboard(board);
      } else if (user.role === 'RIDER') {
        setRiderRequests(await api.get<PickupRequest[]>('/requests', token));
      } else {
        const [myDonations, board] = await Promise.all([api.get<Donation[]>('/donations', token), api.get<LeaderboardEntry[]>('/leaderboard', token)]);
        setDonations(myDonations);
        setLeaderboard(board);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [token, user?.role]);

  if (loading) return <LoadingView label="Loading command center..." />;

  return (
    <AppScreen onRefresh={load}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Sharebite Mobile</Text>
        <Text style={styles.title}>{user?.name ?? 'Operator'}</Text>
        <Text style={styles.subtitle}>A mobile-first rescue console modeled on the Sharebite platform and tuned for smaller screens.</Text>
      </View>
      {error ? <EmptyState title="Could not load dashboard" description={error} /> : null}

      {user?.role === 'ADMIN' && adminStats ? (
        <>
          <View style={styles.grid}>
            <StatTile label="Users" value={adminStats.stats.totalUsers} />
            <StatTile label="Donations" value={adminStats.stats.totalDonations} />
            <StatTile label="Requests" value={adminStats.stats.totalRequests} />
            <StatTile label="Weight Saved" value={adminStats.stats.totalWeightSaved} suffix="kg" />
          </View>
          <SectionCard title="Recent logs">{adminStats.recentLogs.map((log) => <Text key={log.id} style={styles.line}>{log.action}</Text>)}</SectionCard>
        </>
      ) : null}

      {user?.role === 'NGO' && ngoStats ? (
        <>
          <View style={styles.grid}>
            <StatTile label="Requests" value={ngoStats.totalRequests} />
            <StatTile label="Pending" value={ngoStats.pendingRequests} />
            <StatTile label="Approved" value={ngoStats.approvedRequests} />
            <StatTile label="Collected" value={ngoStats.totalWeightCollected} suffix="kg" />
          </View>
          <SectionCard title="Available donations">{ngoStats.availableDonations.map((item) => <Text key={item.id} style={styles.line}>{item.title}</Text>)}</SectionCard>
        </>
      ) : null}

      {user?.role === 'RIDER' ? (
        <View style={styles.grid}>
          <StatTile label="Open Bounties" value={riderRequests.filter((item) => item.status === 'APPROVED' && !item.riderId).length} />
          <StatTile label="Assigned" value={riderRequests.filter((item) => item.status === 'ASSIGNED').length} />
          <StatTile label="On The Way" value={riderRequests.filter((item) => item.status === 'ON_THE_WAY').length} />
          <StatTile label="Completed" value={riderRequests.filter((item) => item.status === 'COMPLETED').length} />
        </View>
      ) : null}

      {user?.role === 'DONOR' ? (
        <>
          <View style={styles.grid}>
            <StatTile label="Total" value={donations.length} />
            <StatTile label="Available" value={donations.filter((item) => item.status === 'AVAILABLE').length} />
            <StatTile label="Approved" value={donations.filter((item) => item.status === 'APPROVED').length} />
            <StatTile label="Collected" value={donations.filter((item) => item.status === 'COLLECTED').length} />
          </View>
          <SectionCard title="Leaderboard">{leaderboard.map((entry, index) => <Text key={entry.userId} style={styles.line}>{index + 1}. {entry.name} • {entry.karma} karma</Text>)}</SectionCard>
        </>
      ) : null}

      <Pressable style={styles.refresh} onPress={() => void load()}><Text style={styles.refreshText}>Refresh dashboard</Text></Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 8 },
  eyebrow: { color: '#D75A2E', fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: '#201714', fontSize: 30, fontWeight: '800' },
  subtitle: { color: '#6C635D', fontSize: 15, lineHeight: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  line: { color: '#4F4540', fontSize: 14, lineHeight: 20 },
  refresh: { alignItems: 'center', backgroundColor: '#201714', borderRadius: 16, paddingVertical: 14 },
  refreshText: { color: '#FFF9F4', fontSize: 15, fontWeight: '700' },
});
