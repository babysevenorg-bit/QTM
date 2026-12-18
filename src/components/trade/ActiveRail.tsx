import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PUSH_EPSILON, USE_MOCK } from '../../lib/config';
import { forceSettleMock } from '../../lib/realtime';
import { money, pct, price, signedMoney, utc } from '../../lib/format';
import { useNow } from '../../hooks/useNow';
import { useQuoteStore } from '../../store/quotes';
import { useTradeStore } from '../../store/trades';
import { colors, numeric, radius } from '../../theme';
import type { Trade } from '../../types';
import { CountdownRing } from './CountdownRing';
import { Pill } from '../ui';

export function ActiveRail() {
  const open = useTradeStore((s) => s.open);
  const quotes = useQuoteStore((s) => s.quotes);
  const now = useNow();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = open.find((t) => t.id === selectedId) ?? null;

  if (open.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No active trades — pick UP or DOWN above to start one.</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {open.map((trade) => {
          const total = trade.duration === '1m' ? 60_000 : 300_000;
          const remaining = Date.parse(trade.expiresAt) - now;
          const quote = quotes[trade.symbol];
          const delta = quote ? (quote.price - trade.lockPrice) / trade.lockPrice : 0;
          const favorable = trade.direction === 'up'
            ? delta > PUSH_EPSILON
            : delta < -PUSH_EPSILON;
          const est = favorable ? trade.stake * 0.85 : -trade.stake;
          return (
            <Pressable
              key={trade.id}
              onPress={() => setSelectedId(trade.id)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
            >
              <CountdownRing total={total} remaining={remaining} size={34} />
              <View style={styles.cardBody}>
                <Text style={styles.symbol}>{trade.symbol.replace('USDT', '')} · {trade.direction.toUpperCase()}</Text>
                <Text style={[styles.est, { color: favorable ? colors.up : colors.down }, numeric]}>
                  {signedMoney(est)}
                </Text>
                <Text style={[styles.meta, numeric]}>{money(trade.stake)} · {pct(delta)}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedId(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSelectedId(null)} />
        <View style={styles.sheet}>
          {selected ? <OpenTradeDetail trade={selected} onClose={() => setSelectedId(null)} /> : null}
        </View>
      </Modal>
    </View>
  );
}

function OpenTradeDetail({ trade, onClose }: { trade: Trade; onClose(): void }) {
  const quote = useQuoteStore((s) => s.quotes[trade.symbol]);
  const now = useNow(500);
  const remaining = Math.max(0, Date.parse(trade.expiresAt) - now);
  return (
    <View style={styles.detail}>
      <View style={styles.detailHead}>
        <Text style={styles.detailTitle}>Trade open</Text>
        <Pill label={`${trade.symbol.replace('USDT', '')} · ${trade.direction.toUpperCase()}`} tone={trade.direction === 'up' ? 'up' : 'down'} />
      </View>
      <View style={styles.detailGrid}>
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Stake</Text><Text style={[styles.detailValue, numeric]}>{money(trade.stake)}</Text></View>
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Lock price</Text><Text style={[styles.detailValue, numeric]}>{price(trade.symbol, trade.lockPrice)}</Text></View>
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Current price</Text><Text style={[styles.detailValue, { color: colors.accent }, numeric]}>{quote ? price(trade.symbol, quote.price) : '—'}</Text></View>
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Expires</Text><Text style={[styles.detailValue, numeric]}>{utc(trade.expiresAt)}</Text></View>
        <View style={styles.detailRow}><Text style={styles.detailLabel}>Time left</Text><Text style={[styles.detailValue, { color: colors.accent }, numeric]}>{(remaining / 1000).toFixed(1)}s</Text></View>
      </View>
      {USE_MOCK ? (
        <Pressable
          onPress={() => { forceSettleMock(); onClose(); }}
          style={styles.forceBtn}
        >
          <Text style={styles.forceText}>Settle now (demo) ⚡</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={onClose} style={styles.closeBtn}>
        <Text style={styles.closeText}>Close</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { paddingHorizontal: 20, paddingVertical: 10 },
  emptyText: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  wrap: { marginTop: 2 },
  row: { gap: 8, paddingHorizontal: 16, paddingVertical: 4 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9, minWidth: 196,
  },
  cardBody: { gap: 1 },
  symbol: { color: colors.text, fontSize: 12, fontWeight: '800' },
  est: { fontSize: 15, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 10 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16 },
  detail: { backgroundColor: colors.surface2, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 14 },
  detailHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  detailGrid: { gap: 10 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { color: colors.muted, fontSize: 11 },
  detailValue: { color: colors.text, fontSize: 13, fontWeight: '700' },
  forceBtn: { backgroundColor: colors.pushDim, borderRadius: radius.sm, paddingVertical: 12, alignItems: 'center' },
  forceText: { color: colors.push, fontWeight: '800', fontSize: 12 },
  closeBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingVertical: 12, alignItems: 'center' },
  closeText: { color: colors.bg, fontWeight: '800' },
});
