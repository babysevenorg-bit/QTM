import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { pairLabel } from '../../lib/assets';
import { api } from '../../lib/api';
import { pipsBetween, positionPnl } from '../../lib/forex';
import { money, price, signedMoney, utc } from '../../lib/format';
import { useAuthStore } from '../../store/auth';
import { useQuoteStore } from '../../store/quotes';
import { useTradeStore } from '../../store/trades';
import { colors, numeric, radius } from '../../theme';
import { Pill } from '../ui';
import type { Position } from '../../types';

export function PositionTicket({ position, onClose }: { position: Position | null; onClose(): void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const quotes = useQuoteStore((s) => s.quotes);
  const closePosition = useTradeStore((s) => s.closePosition);
  const refreshBalance = useAuthStore((s) => s.refreshBalance);

  if (!position) return null;

  const isOpen = position.status === 'open';
  const mark = isOpen ? (quotes[position.symbol]?.price ?? position.entryPrice) : (position.exitPrice ?? position.entryPrice);
  const pnl = isOpen ? positionPnl(position, mark) : position.pnl;
  const pips = pipsBetween(position.symbol, position.entryPrice, mark) * (position.side === 'buy' ? 1 : -1);
  const tone = pnl >= 0 ? colors.up : colors.down;
  const reason = position.closeReason === 'take_profit'
    ? 'Take profit reached — closed automatically'
    : position.closeReason === 'stop_loss'
      ? 'Stop loss reached — closed automatically'
      : 'Position closed at market';

  const close = async () => {
    setBusy(true); setError(null);
    try {
      const { position: closed } = await api.closePosition(position.id);
      closePosition(closed);
      await refreshBalance();
    } catch (e: any) {
      setError(e?.message ?? 'Could not close position');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.card}>
          <View style={styles.hero}>
            <Text style={styles.title}>{pairLabel(position.symbol)}</Text>
            <Pill
              label={isOpen
                ? `${position.side.toUpperCase()} · OPEN`
                : position.autoClosed
                  ? position.closeReason === 'take_profit' ? 'TP HIT' : 'SL HIT'
                  : `${position.side.toUpperCase()} · CLOSED`}
              tone={isOpen
                ? position.side === 'buy' ? 'up' : 'down'
                : pnl >= 0 ? 'up' : 'down'}
            />
            <Text style={[styles.pnl, { color: tone }, numeric]}>{signedMoney(pnl)}</Text>
            <Text style={[styles.pips, { color: tone }, numeric]}>
              {pips >= 0 ? '+' : ''}{pips.toFixed(1)} pips · {position.lots} lots
            </Text>
          </View>

          <View style={styles.rows}>
            <Row label="Entry" value={price(position.symbol, position.entryPrice)} />
            <Row label={isOpen ? 'Current' : 'Exit'} value={price(position.symbol, mark)} />
            <Row label="Take profit" value={position.takeProfit ? price(position.symbol, position.takeProfit) : '—'} />
            <Row label="Stop loss" value={position.stopLoss ? price(position.symbol, position.stopLoss) : '—'} />
            <Row label="Opened" value={utc(position.openedAt)} />
            {!isOpen && position.closedAt ? <Row label="Closed" value={utc(position.closedAt)} /> : null}
            <Row label="Pip value" value={money(10 * position.lots)} />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {isOpen ? (
            <Pressable onPress={close} disabled={busy} style={[styles.action, busy && styles.actionBusy]}>
              <Text style={styles.actionText}>{busy ? 'Closing…' : 'Close position'}</Text>
            </Pressable>
          ) : (
            <Text style={styles.realized}>{reason} · P/L added to balance</Text>
          )}
          <Pressable onPress={onClose} style={styles.done}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, numeric]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12, paddingBottom: 18 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 18, gap: 14 },
  hero: { alignItems: 'center', gap: 4, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { color: colors.text, fontSize: 18, fontWeight: '900' },
  pnl: { fontSize: 32, fontWeight: '900', marginTop: 4 },
  pips: { fontSize: 11, fontWeight: '700' },
  rows: { gap: 9 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowLabel: { color: colors.muted, fontSize: 11 },
  rowValue: { color: colors.text, fontSize: 12, fontWeight: '700' },
  error: { color: colors.down, fontSize: 11 },
  action: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingVertical: 13, alignItems: 'center' },
  actionBusy: { backgroundColor: colors.surface2 },
  actionText: { color: colors.bg, fontWeight: '900' },
  realized: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  done: { paddingVertical: 8, alignItems: 'center' },
  doneText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
});
