import React from 'react';
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useAuthStore } from '../../src/store/auth';
import { colors, radius, space } from '../../src/theme';
import { Card as UICard, SectionTitle } from '../../src/components/ui';
import { Logo } from '../../src/components/Logo';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  const confirmSignOut = () => {
    Alert.alert('Sign out?', 'Your demo balance is stored on the server and will be here when you return.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Logo />
      <Text style={styles.pageTitle}>Profile</Text>

      <UICard style={{ gap: 14 }}>
        <View>
          <SectionTitle>Email</SectionTitle>
          <Text style={styles.value}>{user?.email ?? '—'}</Text>
        </View>
        <View>
          <SectionTitle>Settlement rule</SectionTitle>
          <Text style={styles.value}>85% payout · ±0.02% push</Text>
        </View>
        <View>
          <SectionTitle>Theme</SectionTitle>
          <Text style={styles.value}>Terminal (dark)</Text>
        </View>
        <View>
          <SectionTitle>Version</SectionTitle>
          <Text style={styles.value}>qtm mobile · v1.0.0</Text>
        </View>
      </UICard>

      <Pressable onPress={confirmSignOut} style={styles.signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: (StatusBar.currentHeight ?? 0) + 20 },
  content: { paddingHorizontal: 16, paddingBottom: 30, gap: space.lg },
  pageTitle: { color: colors.text, fontSize: 28, fontWeight: '900' },
  value: { color: colors.text, fontSize: 14, fontWeight: '700' },
  signOut: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.down, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  signOutText: { color: colors.down, fontWeight: '800' },
});
