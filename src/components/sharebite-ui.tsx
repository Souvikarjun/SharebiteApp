import React, { ReactNode } from 'react';
import { ActivityIndicator, KeyboardTypeOptions, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { UserRole } from '@/types/sharebite';

export function AppScreen({ children, description, onRefresh, title }: { children: ReactNode; description?: string; onRefresh?: () => void | Promise<void>; title?: string }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor="#D75A2E" /> : undefined}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {description ? <Text style={styles.description}>{description}</Text> : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function SectionCard({ children, subtitle, title }: { children: ReactNode; subtitle?: string; title: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
      <View style={styles.cardContent}>{children}</View>
    </View>
  );
}

export function LoadingView({ label }: { label: string }) {
  return (
    <SafeAreaView style={styles.loadingScreen}>
      <ActivityIndicator color="#D75A2E" size="large" />
      <Text style={styles.loadingLabel}>{label}</Text>
    </SafeAreaView>
  );
}

export function EmptyState({ description, title }: { description: string; title: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
    </View>
  );
}

export function StatTile({ label, suffix, value }: { label: string; suffix?: string; value: number | string }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statValue}>{value}{suffix ? ` ${suffix}` : ''}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function FormInput({ autoCapitalize, keyboardType, label, multiline, onChangeText, secureTextEntry, value }: { autoCapitalize?: TextInputProps['autoCapitalize']; keyboardType?: KeyboardTypeOptions; label: string; multiline?: boolean; onChangeText: (value: string) => void; secureTextEntry?: boolean; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput autoCapitalize={autoCapitalize} keyboardType={keyboardType} multiline={multiline} onChangeText={onChangeText} placeholderTextColor="#9C9088" secureTextEntry={secureTextEntry} style={[styles.input, multiline ? styles.inputMultiline : null]} value={value} />
    </View>
  );
}

export function RoleSelector({ onChange, value }: { onChange: (value: UserRole) => void; value: UserRole }) {
  const roles: UserRole[] = ['DONOR', 'NGO', 'RIDER', 'ADMIN'];
  return (
    <View style={styles.roleWrap}>
      {roles.map((role) => {
        const active = value === role;
        return (
          <Pressable key={role} onPress={() => onChange(role)} style={[styles.roleChip, active ? styles.roleChipActive : null]}>
            <Text style={[styles.roleChipText, active ? styles.roleChipTextActive : null]}>{role}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#FFF8F1', flex: 1 },
  container: { backgroundColor: '#FFF8F1', gap: 16, paddingBottom: 36, paddingHorizontal: 18, paddingTop: 12 },
  title: { color: '#201714', fontSize: 28, fontWeight: '800' },
  description: { color: '#6C635D', fontSize: 15, lineHeight: 22, marginTop: -6 },
  card: { backgroundColor: '#FFFDF9', borderColor: '#F0E1D4', borderRadius: 22, borderWidth: 1, gap: 10, padding: 18 },
  cardTitle: { color: '#201714', fontSize: 18, fontWeight: '800' },
  cardSubtitle: { color: '#7A6C63', fontSize: 13, marginTop: -4 },
  cardContent: { gap: 12 },
  loadingScreen: { alignItems: 'center', backgroundColor: '#FFF8F1', flex: 1, gap: 14, justifyContent: 'center' },
  loadingLabel: { color: '#6C635D', fontSize: 15, fontWeight: '600' },
  emptyState: { alignItems: 'center', backgroundColor: '#FFF2E8', borderRadius: 20, gap: 6, padding: 20 },
  emptyTitle: { color: '#201714', fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptyDescription: { color: '#6C635D', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  statTile: { backgroundColor: '#FFF2E8', borderRadius: 18, minWidth: '47%', paddingHorizontal: 16, paddingVertical: 16 },
  statValue: { color: '#7C341D', fontSize: 26, fontWeight: '800' },
  statLabel: { color: '#6C635D', fontSize: 13, marginTop: 4 },
  field: { gap: 8 },
  fieldLabel: { color: '#4F4540', fontSize: 13, fontWeight: '700' },
  input: { backgroundColor: '#FFF7F0', borderColor: '#E9D7C8', borderRadius: 16, borderWidth: 1, color: '#201714', fontSize: 15, paddingHorizontal: 14, paddingVertical: 14 },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  roleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleChip: { backgroundColor: '#FFF2E8', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  roleChipActive: { backgroundColor: '#D75A2E' },
  roleChipText: { color: '#7C341D', fontSize: 13, fontWeight: '700' },
  roleChipTextActive: { color: '#FFF9F4' },
});
