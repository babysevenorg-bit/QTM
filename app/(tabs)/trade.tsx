import React, { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Logo } from '../../src/components/Logo';
import { ActiveRail } from '../../src/components/trade/ActiveRail';
import { CandleChart } from '../../src/components/trade/CandleChart';
import {
  ChartTools, type IndicatorState,
} from '../../src/components/trade/ChartTools';
import { ForexPanel } from '../../src/components/trade/ForexPanel';
import { MarketHeader } from '../../src/components/trade/MarketHeader';
import { MarketSheet } from '../../src/components/trade/MarketSheet';
import { ModeSwitch } from '../../src/components/trade/ModeSwitch';
import { PositionsRail } from '../../src/components/trade/PositionsRail';
import { ReceiptSheet } from '../../src/components/trade/ReceiptSheet';
import { TradePanel } from '../../src/components/trade/TradePanel';
import {
  assetFor, assetsForMode, pipUnit, pipValue, type MarketMode,
} from '../../src/lib/assets';
import { api } from '../../src/lib/api';
import { money } from '../../src/lib/format';
import { subscribeRealtime } from '../../src/lib/realtime';
import { useAuthStore } from '../../src/store/auth';
import { useQuoteStore } from '../../src/store/quotes';
import { useTradeStore } from '../../src/store/trades';
import { colors, numeric, radius } from '../../src/theme';
import type { Timeframe } from '../../src/types';

export default function TradeScreen() {
  const params = useLocalSearchParams<{ mode?: string; position?: string }>();
  const [mode, setMode] = useState<MarketMode>('binary');
  const [symbols, setSymbols] = useState<Record<MarketMode, string>>({
    binary: 'BTCUSDT', forex: 'EURUSD', indices: 'NAS100',
  });
  const [timeframe, setTimeframe] = useState<Timeframe>('1s');
  const [indicators, setIndicators] = useState<IndicatorState>({ ema: false, bb: false });
  const [marketOpen, setMarketOpen] = useState(false);
  const [autoSettled, setAutoSettled] = useState<string | null>(null);

  const symbol = symbols[mode];
  const assets = assetsForMode(mode);
  const asset = assetFor(symbol);

  const balance = useAuthStore((s) => s.balance);
  const quote = useQuoteStore((s) => s.quotes[symbol]);
  const connection = useQuoteStore((s) => s.connection);
  const receiptTargetId = useTradeStore((s) => s.receiptTargetId);
  const setReceiptTarget = useTradeStore((s) => s.setReceiptTarget);
  const activeId = autoSettled ?? receiptTargetId;
  const receiptTrade = useTradeStore((s) =>
    activeId ? [...s.recent, ...s.open].find((t) => t.id === activeId) ?? null : null,
  );
  const receipt = useTradeStore((s) => (activeId ? s.receipts[activeId] ?? null : null));
  const openPosition = useTradeStore((s) =>
    s.positions.find((p) => p.status === 'open' && p.symbol === symbol) ?? null,
  );

  useEffect(() => {
    void api.quotes().then(({ quotes }) => useQuoteStore.getState().applyQuotes(quotes)).catch(() => {});
    void useTradeStore.getState().hydrate();
  }, []);

  useEffect(() => subscribeRealtime({
    onSettled: (t) => setAutoSettled(t.id),
  }), []);

  useEffect(() => {
    if (params.mode === 'forex' || params.mode === 'indices') setMode(params.mode);
    if (params.position) useTradeStore.getState().setPositionTicket(params.position);
  }, [params.mode, params.position]);

  const selectSymbol = (next: string) => setSymbols((prev) => ({ ...prev, [mode]: next }));
  const toggleIndicator = (key: keyof IndicatorState) =>
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));

  const closeReceipt = () => {
    setAutoSettled(null);
    setReceiptTarget(null);
  };

  const dotColor = connection === 'live' ? colors.up : connection === 'offline' ? colors.down : colors.push;

  return (
    <View style={styles.screen}>
      <LinearGradient colors={[colors.bg, '#0E1620']} style={styles.headerBg}>
        <View style={styles.header}>
          <Logo compact />
          <View style={styles.balance}>
            <Ionicons name="wallet-outline" size={13} color={colors.accent} />
            <Text style={[styles.balanceValue, numeric]}>{money(balance)}</Text>
            <Text style={styles.balanceCurrency}>DEMO</Text>
          </View>
          <View style={styles.status}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            <Text style={styles.statusText}>{connection === 'live' ? 'LIVE' : connection.toUpperCase()}</Text>
          </View>
        </View>
        <View style={styles.modeWrap}>
          <ModeSwitch mode={mode} onChange={setMode} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.chartCard}>
          <MarketHeader symbol={symbol} quote={quote} assets={assets} onPress={() => setMarketOpen(true)} />
          <MarketStats mode={mode} symbol={symbol} />
          <CandleChart
            key={`${mode}-${symbol}-${timeframe}`}
            symbol={symbol}
            quote={quote}
            height={246}
            smooth={mode !== 'binary'}
            digits={asset?.digits ?? 2}
            timeframe={timeframe}
            showEma={indicators.ema}
            showBb={indicators.bb}
            marker={mode !== 'binary' && openPosition
              ? {
                  price: openPosition.entryPrice,
                  label: 'ENTRY',
                  color: openPosition.side === 'buy' ? colors.up : colors.down,
                }
              : null}
          />
          <ChartTools
            symbol={symbol}
            timeframe={timeframe}
            onTimeframe={setTimeframe}
            indicators={indicators}
            onToggle={toggleIndicator}
          />
        </View>

        {mode === 'binary' ? (
          <TradePanel symbol={symbol} />
        ) : (
          <ForexPanel symbol={symbol} quote={quote} mode={mode === 'indices' ? 'indices' : 'forex'} />
        )}
        {mode === 'binary' ? <ActiveRail /> : <PositionsRail />}
      </ScrollView>

      <MarketSheet
        visible={marketOpen}
        symbol={symbol}
        assets={assets}
        kind={mode}
        onSelect={selectSymbol}
        onClose={() => setMarketOpen(false)}
      />
      <ReceiptSheet trade={receiptTrade} receipt={receipt} onClose={closeReceipt} />
    </View>
  );
}

function MarketStats({ mode, symbol }: { mode: MarketMode; symbol: string }) {
  const asset = assetFor(symbol);
  const unit = pipUnit(symbol).toUpperCase();
  const items = mode === 'binary'
    ? [
        { label: 'PAYOUT', value: '85%' },
        { label: 'EXPIRY', value: '1M / 5M' },
        { label: 'SOURCE', value: 'BINANCE' },
      ]
    : mode === 'forex'
      ? [
          { label: 'SPREAD', value: `${asset?.spreadPips ?? 0} PIP` },
          { label: 'PIP VALUE', value: `$${pipValue(symbol).toFixed(0)}/LOT` },
          { label: 'SOURCE', value: 'SIMULATED' },
        ]
      : [
          { label: 'SPREAD', value: `${asset?.spreadPips ?? 0} PT` },
          { label: `${unit} VALUE`, value: `$${(pipValue(symbol) * 10).toFixed(1)}/PT` },
          { label: 'SOURCE', value: 'SIMULATED' },
        ];

  return (
    <View style={styles.stats}>
      {items.map((item) => (
        <View key={item.label} style={styles.stat}>
          <Text style={styles.statLabel}>{item.label}</Text>
          <Text style={[styles.statValue, numeric]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  headerBg: { paddingTop: (StatusBar.currentHeight ?? 0) + 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  balance: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.pill, paddingVertical: 8,
  },
  balanceValue: { color: colors.text, fontSize: 13, fontWeight: '800' },
  balanceCurrency: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  modeWrap: { paddingHorizontal: 16, paddingTop: 12 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 26, gap: 12 },
  chartCard: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, overflow: 'hidden',
  },
  stats: {
    flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: colors.surface2, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  stat: { flex: 1, gap: 2 },
  statLabel: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 0.9 },
  statValue: { color: colors.text, fontSize: 10, fontWeight: '800' },
});
