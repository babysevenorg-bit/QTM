import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useAuthStore } from '../../store/auth';
import { useTradeStore } from '../../store/trades';
import { colors, numeric, radius, space } from '../../theme';
import type { Direction, Duration } from '../../types';
import { Button, Card, Chip, SectionTitle } from '../ui';

const QUICK = [5, 10, 25, 50];

export function TradePanel({ symbol }: { symbol: string }) {
  const [duration, setDuration] = useState<Duration>('1m');
  const [stakeText, setStakeText] = useState('10');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const balance = useAuthStore((s) => s.balance);
  const addTrade = useTradeStore((s) => s.addTrade);

  const stake = Number(stakeText) || 0;
  const payout = stake * 1.85;

  useEffect(() => { setError(null); }, [symbol]);

  const place = async (direction: Direction) => {
    if (stake < 1 || stake > 1000) {
      setError('Stake must be between $1 and $1,000');
      return;
    }
    if (stake > balance) {
      setError('Not enough demo balance');
      return;
    }
    setError(null);
    setPlacing(true);
    try {
      const { trade } = await api.placeTrade({ symbol, direction, stake, duration });
      addTrade(trade);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (e: any) {
      setError(e?.message ?? 'Could not place trade');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.expiryGroup}>
          <SectionTitle>Expiry</SectionTitle>
          <View style={styles.chips}>
            <Chip label="1M" active={duration === '1m'} onPress={() => setDuration('1m')} />
            <Chip label="5M" active={duration === '5m'} onPress={() => setDuration('5m')} />
          </View>
        </View>
        <View style={styles.payoutBadge}>
          <Text style={styles.payoutLabel}>PAYOUT</Text>
          <Text style={[styles.payoutValue, numeric]}>85%</Text>
        </View>
      </View>

      <View style={styles.stakeHeader}>
        <SectionTitle>Stake</SectionTitle>
        <Text style={[styles.balance, numeric]}>Balance {money(balance)}</Text>
      </View>
      <View style={styles.stakeRow}>
        <Text style={styles.dollar}>$</Text>
        <TextInput
          value={stakeText}
          onChangeText={setStakeText}
          keyboardType="decimal-pad"
          placeholder="10"
          placeholderTextColor={colors.muted}
          style={[styles.input, numeric]}
          maxLength={7}
        />
        <View style={styles.quick}>
          {QUICK.map((v) => (
            <Chip
              key={v}
              label={String(v)}
              active={stake === v}
              tone="neutral"
              onPress={() => setStakeText(String(v))}
            />
          ))}
          <Chip
            label="MAX"
            active={stake === Math.floor(balance)}
            tone="accent"
            onPress={() => setStakeText(String(Math.max(1, Math.floor(balance))))}
          />
        </View>
      </View>

      <View style={styles.mathRow}>
        <Text style={[styles.mathWin, numeric]}>WIN +{money(payout - stake)}</Text>
        <Text style={[styles.mathLoss, numeric]}>LOSS −{money(stake)}</Text>
        <Text style={[styles.mathBe, numeric]}>B/E {(100 / 1.85).toFixed(1)}%</Text>
      </View>
      <Text style={[styles.rule, numeric]}>Within ±0.02% of lock = push (stake refunded)</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button label={`↑ UP  +${money(payout - stake)}`} tone="up" onPress={() => place('up')} disabled={placing} loading={placing} />
        <Button label={`↓ DOWN  +${money(payout - stake)}`} tone="down" onPress={() => place('down')} disabled={placing} loading={placing} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, paddingVertical: space.lg },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expiryGroup: { gap: 2 },
  chips: { flexDirection: 'row', gap: 8 },
  payoutBadge: {
    backgroundColor: colors.accentDim, borderRadius: radius.sm,
    paddingHorizontal: 12, paddingVertical: 8, alignItems: 'flex-end',
  },
  payoutLabel: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  payoutValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  stakeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  balance: { color: colors.muted, fontSize: 10, marginBottom: 6 },
  stakeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dollar: { color: colors.muted, fontSize: 18, fontWeight: '700' },
  input: {
    width: 82, height: 44, borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.bg, color: colors.text,
    fontSize: 17, fontWeight: '700', paddingHorizontal: 10,
  },
  quick: { flex: 1, flexDirection: 'row', gap: 5, justifyContent: 'flex-end', flexWrap: 'wrap' },
  mathRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.surface2, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 8,
  },
  mathWin: { color: colors.up, fontSize: 10, fontWeight: '800' },
  mathLoss: { color: colors.down, fontSize: 10, fontWeight: '800' },
  mathBe: { color: colors.accent, fontSize: 10, fontWeight: '800' },
  rule: { color: colors.muted, fontSize: 10, lineHeight: 14 },
  error: { color: colors.down, fontSize: 11, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 2 },
});
