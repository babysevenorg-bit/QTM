import React from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { money, pct, price, utc } from '../../lib/format';
import { colors, numeric, radius } from '../../theme';
import type { Receipt, Trade } from '../../types';

export function ReceiptSheet({
  trade, receipt, onClose,
}: { trade: Trade | null; receipt: Receipt | null; onClose(): void }) {
  if (!trade || !receipt) return null;

  const tone = receipt.result === 'win'
    ? colors.up : receipt.result === 'loss' ? colors.down : colors.push;
  const title = receipt.result === 'win'
    ? 'WIN' : receipt.result === 'loss' ? 'LOSS' : 'PUSH';
  const headline = receipt.result === 'loss'
    ? `−${money(receipt.stake)}`
    : `+${money(receipt.result === 'win' ? receipt.payout : receipt.stake)}`;
  const equation = receipt.result === 'win'
    ? `${money(receipt.stake)} × 1.85 = ${money(receipt.payout)} credited`
    : receipt.result === 'push'
      ? `${money(receipt.stake)} refunded — price stayed within ±0.02%`
      : `${money(receipt.stake)} stake not returned — price moved against your direction`;

  const openSource = () => { Linking.openURL(receipt.source.url).catch(() => {}); };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <ScrollView style={styles.card} contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <Text style={[styles.result, { color: tone }]}>{title}</Text>
            <Text style={[styles.headline, { color: tone }, numeric]}>{headline}</Text>
            <Text style={styles.sub}>
              {trade.symbol.replace('USDT', '')} · {trade.direction.toUpperCase()} · {trade.duration.toUpperCase()} · #{trade.shortId}
            </Text>
          </View>

          <View style={styles.block}>
            <Row label="Lock" value={price(trade.symbol, receipt.lockPrice)} />
            <Text style={styles.source}>binance ticker/price · {utc(trade.lockedAt, true)}</Text>
            <Row label="Expiry" value={price(trade.symbol, receipt.expiryPrice)} />
            <Text style={styles.source}>binance 1s kline close · {utc(receipt.source.observedAt)}</Text>
            <Row label="Change" value={pct(receipt.deltaPct)} valueColor={tone} />
          </View>

          <View style={[styles.equation, { borderColor: tone }]}>
            <Text style={[styles.equationText, numeric]}>{equation}</Text>
            {receipt.result === 'win' ? (
              <Text style={styles.equationNote}>Includes your {money(receipt.stake)} stake</Text>
            ) : null}
          </View>

          <Pressable onPress={openSource} style={styles.sourceLink}>
            <Text style={styles.sourceLinkText}>View source candle on Binance ↗</Text>
          </Pressable>

          <Text style={styles.rule}>{receipt.rule}</Text>
          <Text style={[styles.id, numeric]}>Trade ID {receipt.tradeId}</Text>

          <Pressable onPress={onClose} style={styles.done}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Row({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, { color: valueColor ?? colors.text }, numeric]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12, paddingBottom: 18 },
  card: {
    maxHeight: '88%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: { padding: 18 },
  hero: { alignItems: 'center', paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  result: { fontSize: 13, fontWeight: '900', letterSpacing: 2 },
  headline: { fontSize: 38, fontWeight: '900', marginTop: 2 },
  sub: { color: colors.muted, fontSize: 11, marginTop: 4, fontWeight: '700' },
  block: { paddingVertical: 14, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  rowLabel: { color: colors.muted, fontSize: 12 },
  rowValue: { fontSize: 15, fontWeight: '800' },
  source: { color: colors.muted, fontSize: 9, textAlign: 'right' },
  equation: {
    borderLeftWidth: 3, paddingLeft: 12, paddingVertical: 8,
    backgroundColor: colors.surface2, borderRadius: radius.sm,
  },
  equationText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  equationNote: { color: colors.muted, fontSize: 10, marginTop: 3 },
  sourceLink: { paddingVertical: 12 },
  sourceLinkText: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  rule: { color: colors.muted, fontSize: 10, marginBottom: 4 },
  id: { color: colors.muted, fontSize: 9, marginBottom: 14 },
  done: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingVertical: 13, alignItems: 'center' },
  doneText: { color: colors.bg, fontWeight: '900', fontSize: 15 },
});
