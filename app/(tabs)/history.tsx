import React, { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Card, Chip, EmptyState, Pill, SectionTitle } from '../../src/components/ui';
import { assetFor, pairLabel } from '../../src/lib/assets';
import { positionPnl } from '../../src/lib/forex';
import { money, pct, signedMoney, utc } from '../../src/lib/format';
import { useQuoteStore } from '../../src/store/quotes';
import { useTradeStore } from '../../src/store/trades';
import { colors, numeric, radius } from '../../src/theme';

type Book = 'binary' | 'positions';
type Filter = 'all' | 'open' | 'settled';

export default function HistoryScreen() {
  const [book, setBook] = useState<Book>('binary');
  const [filter, setFilter] = useState<Filter>('all');
  const open = useTradeStore((s) => s.open);
  const recent = useTradeStore((s) => s.recent);
  const positions = useTradeStore((s) => s.positions);
  const quotes = useQuoteStore((s) => s.quotes);
  const setReceiptTarget = useTradeStore((s) => s.setReceiptTarget);
  const setPositionTicket = useTradeStore((s) => s.setPositionTicket);

  const trades = useMemo(
    () => [...open, ...recent].sort((a, b) => Date.parse(b.acceptedAt) - Date.parse(a.acceptedAt)),
    [open, recent],
  );
  const sortedPositions = useMemo(
    () => [...positions].sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt)),
    [positions],
  );
  const realizedBinary = useMemo(
    () => recent.reduce((sum, t) => sum + t.payout - t.stake, 0),
    [recent],
  );
  const realizedPositions = useMemo(
    () => positions.filter((p) => p.status === 'closed').reduce((sum, p) => sum + p.pnl, 0),
    [positions],
  );
  const realized = realizedBinary + realizedPositions;

  const tradeList = trades.filter((t) =>
    filter === 'all' ? true : filter === 'open' ? t.status === 'open' : t.status !== 'open',
  );
  const positionList = sortedPositions.filter((p) =>
    filter === 'all' ? true : filter === 'open' ? p.status === 'open' : p.status === 'closed',
  );
  const empty = book === 'binary' ? tradeList.length === 0 : positionList.length === 0;

  const openTrade = (id: string, status: string) => {
    if (status !== 'open') setReceiptTarget(id);
    router.push('/(tabs)/trade');
  };
  const openPosition = (id: string, symbol: string) => {
    const mode = assetFor(symbol)?.kind === 'index' ? 'indices' : 'forex';
    setPositionTicket(id);
    router.push({ pathname: '/(tabs)/trade', params: { mode, position: id } });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>History</Text>
      <Card style={styles.summary}>
        <SectionTitle>Realized P/L · all books</SectionTitle>
        <Text style={[styles.pl, { color: realized >= 0 ? colors.up : colors.down }, numeric]}>
          {signedMoney(realized)}
        </Text>
        <Text style={[styles.summaryMeta, numeric]}>
          Binary {recent.length} · Positions {positions.filter((p) => p.status === 'closed').length}
        </Text>
      </Card>

      <View style={styles.filters}>
        <Chip label="Binary" active={book === 'binary'} onPress={() => setBook('binary')} />
        <Chip label="Positions" active={book === 'positions'} onPress={() => setBook('positions')} />
      </View>
      <View style={styles.filters}>
        <Chip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Open" active={filter === 'open'} onPress={() => setFilter('open')} />
        <Chip label="Settled" active={filter === 'settled'} onPress={() => setFilter('settled')} />
      </View>

      {empty ? (
        <EmptyState
          title={book === 'binary' ? 'No binary trades here yet' : 'No positions here yet'}
          hint="Placed trades and opened positions appear in their own book."
        />
      ) : book === 'binary' ? (
        <View style={styles.list}>
          {tradeList.map((t) => {
            const tone = t.status === 'open' ? 'accent' : t.result === 'win' ? 'up' : t.result === 'loss' ? 'down' : 'push';
            const label = t.status === 'open' ? 'OPEN' : (t.result ?? '').toUpperCase();
            return (
              <Pressable
                key={t.id}
                onPress={() => openTrade(t.id, t.status)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
              >
                <View style={styles.rowLeft}>
                  <Text style={styles.symbol}>{pairLabel(t.symbol)} · {t.direction.toUpperCase()}</Text>
                  <Text style={[styles.time, numeric]}>{utc(t.acceptedAt)} · {t.duration.toUpperCase()}</Text>
                </View>
                <View style={styles.rowRight}>
                  <Pill label={label} tone={tone} />
                  <Text style={[styles.amount, numeric]}>{money(t.stake)}</Text>
                  {t.deltaPct !== null ? (
                    <Text style={[styles.delta, numeric]}>{pct(t.deltaPct)}</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.list}>
          {positionList.map((p) => {
            const isOpen = p.status === 'open';
            const mark = isOpen ? (quotes[p.symbol]?.price ?? p.entryPrice) : (p.exitPrice ?? p.entryPrice);
            const pnl = isOpen ? positionPnl(p, mark) : p.pnl;
            return (
              <Pressable
                key={p.id}
                onPress={() => openPosition(p.id, p.symbol)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
              >
                <View style={styles.rowLeft}>
                  <Text style={styles.symbol}>{pairLabel(p.symbol)} · {p.side.toUpperCase()}</Text>
                  <Text style={[styles.time, numeric]}>
                    {utc(p.openedAt)} · {p.lots} lots{p.autoClosed ? ` · ${p.closeReason?.replace('_', ' ')}` : ''}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Pill label={isOpen ? 'OPEN' : 'CLOSED'} tone={isOpen ? 'accent' : pnl >= 0 ? 'up' : 'down'} />
                  <Text style={[styles.amount, { color: pnl >= 0 ? colors.up : colors.down }, numeric]}>
                    {signedMoney(pnl)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: (StatusBar.currentHeight ?? 0) + 20 },
  content: { paddingHorizontal: 16, paddingBottom: 30, gap: 14 },
  pageTitle: { color: colors.text, fontSize: 28, fontWeight: '900' },
  summary: { gap: 4 },
  pl: { fontSize: 32, fontWeight: '900' },
  summaryMeta: { color: colors.muted, fontSize: 11 },
  filters: { flexDirection: 'row', gap: 8 },
  list: { gap: 8 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12,
  },
  rowLeft: { gap: 3, flex: 1 },
  symbol: { color: colors.text, fontSize: 14, fontWeight: '800' },
  time: { color: colors.muted, fontSize: 10 },
  rowRight: { alignItems: 'flex-end', gap: 3 },
  amount: { color: colors.text, fontSize: 13, fontWeight: '700' },
  delta: { color: colors.muted, fontSize: 10 },
});
