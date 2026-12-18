import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { assetFor, pipUnit, pipValue } from '../../lib/assets';
import { api } from '../../lib/api';
import { executionPrice } from '../../lib/forex';
import { money, price } from '../../lib/format';
import { useAuthStore } from '../../store/auth';
import { useTradeStore } from '../../store/trades';
import { colors, numeric, radius, space } from '../../theme';
import type { Quote, Side } from '../../types';
import { Button, Card, Chip, SectionTitle } from '../ui';

const LOTS = [0.01, 0.1, 0.5, 1];

export function ForexPanel({
  symbol, quote, mode = 'forex',
}: { symbol: string; quote?: Quote; mode?: 'forex' | 'indices' }) {
  const [lots, setLots] = useState(0.1);
  const [tpText, setTpText] = useState('');
  const [slText, setSlText] = useState('');
  const [busy, setBusy] = useState<Side | null>(null);
  const [error, setError] = useState<string | null>(null);
  const addPosition = useTradeStore((s) => s.addPosition);
  const refreshBalance = useAuthStore((s) => s.refreshBalance);
  const asset = assetFor(symbol);
  const unit = pipUnit(symbol);
  const tp = Number(tpText) || null;
  const sl = Number(slText) || null;
  const rr = tp && sl ? (tp / sl).toFixed(2) : null;

  useEffect(() => {
    setError(null); setTpText(''); setSlText(''); setLots(0.1);
  }, [symbol]);

  const open = async (side: Side) => {
    if (tp !== null && tp <= 0) { setError('Take profit must be positive'); return; }
    if (sl !== null && sl <= 0) { setError('Stop loss must be positive'); return; }
    setError(null);
    setBusy(side);
    try {
      const { position } = await api.placePosition({
        symbol, side, lots,
        takeProfitPips: tp,
        stopLossPips: sl,
      });
      addPosition(position);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      void refreshBalance();
    } catch (e: any) {
      setError(e?.message ?? 'Could not open position');
    } finally {
      setBusy(null);
    }
  };

  const mid = quote?.price ?? 0;
  const availableLots = LOTS.filter((v) => v >= (asset?.minStake ?? 0.01));

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View>
          <SectionTitle>Position size</SectionTitle>
          <View style={styles.lots}>
            {availableLots.map((v) => (
              <Chip
                key={v}
                label={String(v)}
                active={lots === v}
                tone="neutral"
                onPress={() => setLots(v)}
              />
            ))}
          </View>
        </View>
        <View style={styles.simBadge}>
          <Text style={styles.simText}>SIMULATED</Text>
          <Text style={[styles.spread, numeric]}>
            {asset?.spreadPips ?? 0} {unit} spread
          </Text>
        </View>
      </View>

      <View style={styles.riskBlock}>
        <View style={styles.riskInput}>
          <Text style={styles.riskLabel}>TAKE PROFIT ({unit.toUpperCase()})</Text>
          <TextInput
            value={tpText}
            onChangeText={setTpText}
            placeholder="optional"
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            style={[styles.riskField, numeric]}
            maxLength={8}
          />
        </View>
        <View style={styles.riskInput}>
          <Text style={styles.riskLabel}>STOP LOSS ({unit.toUpperCase()})</Text>
          <TextInput
            value={slText}
            onChangeText={setSlText}
            placeholder="optional"
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            style={[styles.riskField, numeric]}
            maxLength={8}
          />
        </View>
        <View style={styles.rr}>
          <Text style={styles.rrLabel}>R:R</Text>
          <Text style={[styles.rrValue, numeric]}>{rr ?? '—'}</Text>
        </View>
      </View>

      <View style={styles.meta}>
        <Text style={styles.metaLabel}>{unit.toUpperCase()} value</Text>
        <Text style={[styles.metaValue, numeric]}>~{money(pipValue(symbol) * lots)} / {unit}</Text>
        <Text style={styles.metaLabel}>Notional</Text>
        <Text style={[styles.metaValue, numeric]}>{money(lots * 100)}</Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button
          label={`BUY  ${mid ? price(symbol, executionPrice(symbol, mid, 'buy')) : '—'}`}
          tone="up"
          onPress={() => open('buy')}
          loading={busy === 'buy'}
          disabled={!!busy}
        />
        <Button
          label={`SELL  ${mid ? price(symbol, executionPrice(symbol, mid, 'sell')) : '—'}`}
          tone="down"
          onPress={() => open('sell')}
          loading={busy === 'sell'}
          disabled={!!busy}
        />
      </View>
      <Text style={styles.note}>
        {mode === 'indices'
          ? 'Index CFD demo · cash-settled · no expiry in simulator.'
          : 'No expiry. TP/SL auto-close on the next tick that reaches your level.'}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, paddingVertical: space.lg },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  lots: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', maxWidth: 230 },
  simBadge: { backgroundColor: colors.pushDim, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 7, alignItems: 'flex-end' },
  simText: { color: colors.push, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  spread: { color: colors.text, fontSize: 11, fontWeight: '700', marginTop: 2 },
  riskBlock: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  riskInput: { flex: 1, gap: 4 },
  riskLabel: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  riskField: {
    height: 40, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface2, color: colors.text, paddingHorizontal: 10, fontSize: 13,
  },
  rr: { width: 46, alignItems: 'center', gap: 4, paddingBottom: 4 },
  rrLabel: { color: colors.muted, fontSize: 8, fontWeight: '800' },
  rrValue: { color: colors.accent, fontSize: 14, fontWeight: '900' },
  meta: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
    backgroundColor: colors.surface2, borderRadius: radius.sm, padding: 10,
  },
  metaLabel: { color: colors.muted, fontSize: 10, flex: 1 },
  metaValue: { color: colors.text, fontSize: 11, fontWeight: '700', textAlign: 'right' },
  error: { color: colors.down, fontSize: 11 },
  actions: { flexDirection: 'row', gap: 10 },
  note: { color: colors.muted, fontSize: 10, textAlign: 'center' },
});
