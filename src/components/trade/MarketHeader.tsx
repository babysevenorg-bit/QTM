import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pairLabel } from '../../lib/assets';
import { pct, price } from '../../lib/format';
import { colors, numeric, radius } from '../../theme';
import type { Asset, Quote } from '../../types';

export function MarketHeader({
  symbol, quote, assets, onPress,
}: { symbol: string; quote?: Quote; assets: Asset[]; onPress(): void }) {
  const asset = assets.find((a) => a.symbol === symbol);
  const short = pairLabel(symbol).replace('/', '').slice(0, 3);
  const up = (quote?.changePct24h ?? 0) >= 0;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Choose market"
      style={({ pressed }) => [styles.header, pressed && { opacity: 0.75 }]}
    >
      <View style={styles.left}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{short}</Text>
        </View>
        <View style={styles.names}>
          <Text style={styles.symbol}>{pairLabel(symbol)}</Text>
          <Text style={styles.meta}>{asset?.name ?? symbol} · 1s candles</Text>
        </View>
        <Ionicons name="chevron-down" size={17} color={colors.muted} />
      </View>

      <View style={styles.right}>
        <Text style={[styles.price, numeric]}>{quote ? price(symbol, quote.price) : '—'}</Text>
        <Text style={[styles.change, { color: up ? colors.up : colors.down }, numeric]}>
          {quote ? pct(quote.changePct24h) : '—'} 24h
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  avatar: {
    width: 38, height: 38, borderRadius: radius.sm,
    backgroundColor: colors.accentDim, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.accent, fontSize: 11, fontWeight: '900' },
  names: { gap: 2 },
  symbol: { color: colors.text, fontSize: 16, fontWeight: '900', letterSpacing: 0.2 },
  meta: { color: colors.muted, fontSize: 10 },
  right: { alignItems: 'flex-end', gap: 2 },
  price: { color: colors.text, fontSize: 15, fontWeight: '800' },
  change: { fontSize: 10, fontWeight: '700' },
});
