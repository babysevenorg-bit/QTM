import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, SectionTitle } from '../../src/components/ui';
import { api } from '../../src/lib/api';
import { money, utc } from '../../src/lib/format';
import { USE_MOCK } from '../../src/lib/config';
import { useAuthStore } from '../../src/store/auth';
import { colors, numeric, radius } from '../../src/theme';

export default function WalletScreen() {
  const balance = useAuthStore((s) => s.balance);
  const { data, isLoading } = useQuery({ queryKey: ['ledger'], queryFn: api.ledger });

  const comingSoon = (name: string) => {
    Alert.alert(
      `${name} — coming soon`,
      'Deposits are not enabled in v1. This app uses a practice balance only. We are wiring real deposits in the next release.',
      [{ text: 'Got it' }],
    );
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Wallet</Text>

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>DEMO BALANCE</Text>
        <Text style={[styles.heroValue, numeric]}>{money(balance)}</Text>
        <Text style={styles.heroNote}>Practice balance. No real money is involved.</Text>
      </View>

      <View style={styles.depositRow}>
        <Pressable onPress={() => comingSoon('M-Pesa')} style={styles.depositBtn}>
          <Text style={styles.depositIcon}>📱</Text>
          <Text style={styles.depositTitle}>M-Pesa deposit</Text>
          <Text style={styles.depositSub}>Coming soon</Text>
        </Pressable>
        <Pressable onPress={() => comingSoon('Binance')} style={styles.depositBtn}>
          <Text style={styles.depositIcon}>₿</Text>
          <Text style={styles.depositTitle}>Binance deposit</Text>
          <Text style={styles.depositSub}>Coming soon</Text>
        </Pressable>
      </View>

      {USE_MOCK ? (
        <Text style={styles.mockNote}>Simulator mode — balances and trades are local to this app.</Text>
      ) : null}

      <Card>
        <SectionTitle>Recent ledger</SectionTitle>
        {isLoading ? (
          <Text style={styles.loading}>Loading…</Text>
        ) : data?.entries.length ? (
          <View style={styles.list}>
            {data.entries.slice(0, 20).map((entry) => (
              <View key={entry.id} style={styles.ledgerRow}>
                <View>
                  <Text style={styles.ledgerType}>{entry.type.replace('.', ' · ')}</Text>
                  <Text style={[styles.ledgerTime, numeric]}>{utc(entry.createdAt)}</Text>
                </View>
                <Text style={[styles.ledgerAmount, { color: entry.amount >= 0 ? colors.up : colors.text }, numeric]}>
                  {entry.amount >= 0 ? '+' : '−'}{money(Math.abs(entry.amount))}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState title="No ledger entries yet" hint="Place a trade to see the balance movements here." />
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: (StatusBar.currentHeight ?? 0) + 20 },
  content: { paddingHorizontal: 16, paddingBottom: 30, gap: 14 },
  pageTitle: { color: colors.text, fontSize: 28, fontWeight: '900' },
  hero: {
    borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accent,
    backgroundColor: colors.surface, padding: 20, gap: 5,
  },
  heroLabel: { color: colors.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  heroValue: { color: colors.text, fontSize: 36, fontWeight: '900' },
  heroNote: { color: colors.muted, fontSize: 11 },
  depositRow: { flexDirection: 'row', gap: 10 },
  depositBtn: {
    flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: 14, gap: 3,
  },
  depositIcon: { fontSize: 20, color: colors.accent },
  depositTitle: { color: colors.text, fontSize: 12, fontWeight: '800' },
  depositSub: { color: colors.muted, fontSize: 10 },
  mockNote: { color: colors.push, fontSize: 10, textAlign: 'center' },
  loading: { color: colors.muted, fontSize: 12 },
  list: { gap: 10, marginTop: 6 },
  ledgerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ledgerType: { color: colors.text, fontSize: 12, fontWeight: '700' },
  ledgerTime: { color: colors.muted, fontSize: 9 },
  ledgerAmount: { fontSize: 13, fontWeight: '800' },
});
