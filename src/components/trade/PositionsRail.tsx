import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { pairLabel } from '../../lib/assets';
import { pipsBetween, positionPnl } from '../../lib/forex';
import { money, price, signedMoney } from '../../lib/format';
import { useQuoteStore } from '../../store/quotes';
import { useTradeStore } from '../../store/trades';
import { colors, numeric, radius } from '../../theme';
import { Pill } from '../ui';
import { PositionTicket } from './PositionTicket';

export function PositionsRail() {
  const positions = useTradeStore((s) => s.positions);
  const ticketId = useTradeStore((s) => s.positionTicketId);
  const setTicket = useTradeStore((s) => s.setPositionTicket);
  const quotes = useQuoteStore((s) => s.quotes);
  const open = positions.filter((p) => p.status === 'open');
  const ticket = positions.find((p) => p.id === ticketId) ?? null;

  if (open.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No open positions — tap BUY or SELL above.</Text>
      </View>
    );
  }

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {open.map((p) => {
          const quote = quotes[p.symbol];
          const mark = quote?.price ?? p.entryPrice;
          const pnl = positionPnl(p, mark);
          const pips = pipsBetween(p.symbol, p.entryPrice, mark) * (p.side === 'buy' ? 1 : -1);
          return (
            <Pressable
              key={p.id}
              onPress={() => setTicket(p.id)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.78 }]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.symbol}>{pairLabel(p.symbol)}</Text>
                <Pill label={p.side.toUpperCase()} tone={p.side === 'buy' ? 'up' : 'down'} />
              </View>
              <Text style={[styles.pnl, { color: pnl >= 0 ? colors.up : colors.down }, numeric]}>
                {signedMoney(pnl)}
              </Text>
              <Text style={[styles.meta, numeric]}>
                {p.lots} lots · {pips >= 0 ? '+' : ''}{pips.toFixed(1)} pips · {price(p.symbol, p.entryPrice)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <PositionTicket position={ticket} onClose={() => setTicket(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { paddingHorizontal: 20, paddingVertical: 10 },
  emptyText: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  row: { gap: 8, paddingHorizontal: 16, paddingVertical: 4 },
  card: {
    minWidth: 208, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  symbol: { color: colors.text, fontSize: 13, fontWeight: '900' },
  pnl: { fontSize: 17, fontWeight: '900' },
  meta: { color: colors.muted, fontSize: 10 },
});
