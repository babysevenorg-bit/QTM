import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pairLabel, type MarketMode } from '../../lib/assets';
import { pct, price } from '../../lib/format';
import { useQuoteStore } from '../../store/quotes';
import { colors, numeric, radius } from '../../theme';
import type { Asset } from '../../types';

export function MarketSheet({
  visible, symbol, assets, kind, onSelect, onClose,
}: {
  visible: boolean;
  symbol: string;
  assets: Asset[];
  kind: MarketMode;
  onSelect(symbol: string): void;
  onClose(): void;
}) {
  const quotes = useQuoteStore((s) => s.quotes);
  const subtitle = kind === 'binary'
    ? 'Live Binance spot pairs · 85% payout'
    : kind === 'indices'
      ? 'Simulated index CFDs · cash-settled · no expiry'
      : 'Simulated demo feed · spreads shown per market';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>Select market</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.list}>
          {assets.map((asset) => {
            const quote = quotes[asset.symbol];
            const active = asset.symbol === symbol;
            const up = (quote?.changePct24h ?? 0) >= 0;
            return (
              <Pressable
                key={asset.symbol}
                onPress={() => { onSelect(asset.symbol); onClose(); }}
                style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && { opacity: 0.75 }]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{pairLabel(asset.symbol).replace('/', '').slice(0, 3)}</Text>
                </View>
                <View style={styles.names}>
                  <Text style={[styles.symbol, active && { color: colors.accent }]}>{pairLabel(asset.symbol)}</Text>
                  <Text style={styles.name}>
                    {asset.kind === 'crypto'
                      ? `${asset.name} · 85% payout`
                      : `${asset.name} · spread ${asset.spreadPips} ${asset.kind === 'index' ? 'pt' : 'pips'}`}
                  </Text>
                </View>
                <View style={styles.values}>
                  <Text style={[styles.price, numeric]}>{quote ? price(asset.symbol, quote.price) : '—'}</Text>
                  <Text style={[styles.change, { color: up ? colors.up : colors.down }, numeric]}>
                    {quote ? pct(quote.changePct24h) : '—'}
                  </Text>
                </View>
                {active ? <Ionicons name="checkmark-circle" size={18} color={colors.accent} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    borderTopWidth: 1, borderColor: colors.border, padding: 18, paddingBottom: 26, gap: 6,
  },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 8 },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 11, marginBottom: 10 },
  list: { gap: 8 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11,
  },
  rowActive: { borderColor: colors.accent },
  avatar: {
    width: 34, height: 34, borderRadius: radius.sm,
    backgroundColor: colors.accentDim, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.accent, fontSize: 10, fontWeight: '900' },
  names: { flex: 1, gap: 2 },
  symbol: { color: colors.text, fontSize: 13, fontWeight: '800' },
  name: { color: colors.muted, fontSize: 10 },
  values: { alignItems: 'flex-end', gap: 2, marginRight: 4 },
  price: { color: colors.text, fontSize: 12, fontWeight: '700' },
  change: { fontSize: 10, fontWeight: '700' },
  close: { marginTop: 8, backgroundColor: colors.surface2, borderRadius: radius.sm, paddingVertical: 13, alignItems: 'center' },
  closeText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
});
