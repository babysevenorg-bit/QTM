import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuoteStore } from '../../store/quotes';
import { colors, numeric, radius } from '../../theme';
import type { Timeframe } from '../../types';

export interface IndicatorState { ema: boolean; bb: boolean }

const TIMEFRAMES: Timeframe[] = ['1s', '5s', '15s', '1m'];
const TF_MS: Record<Timeframe, number> = { '1s': 1000, '5s': 5000, '15s': 15_000, '1m': 60_000 };
export { TF_MS };

export function ChartTools({
  symbol, timeframe, onTimeframe, indicators, onToggle,
}: {
  symbol: string;
  timeframe: Timeframe;
  onTimeframe(tf: Timeframe): void;
  indicators: IndicatorState;
  onToggle(key: keyof IndicatorState): void;
}) {
  const history = useQuoteStore((s) => s.history[symbol]);
  const series = history ?? [];
  const from = series[Math.max(0, series.length - 11)];
  const to = series[series.length - 1];
  const momentum = from && to && from !== 0 ? (to - from) / from : null;
  const rising = (momentum ?? 0) >= 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.timeframes}>
        {TIMEFRAMES.map((tf) => (
          <Pressable
            key={tf}
            onPress={() => onTimeframe(tf)}
            accessibilityRole="button"
            accessibilityState={{ selected: timeframe === tf }}
            style={({ pressed }) => [
              styles.tf,
              timeframe === tf && styles.tfActive,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.tfText, timeframe === tf && { color: colors.accent }]}>
              {tf.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.right}>
        <Pressable
          onPress={() => onToggle('ema')}
          accessibilityRole="button"
          accessibilityState={{ selected: indicators.ema }}
          style={[styles.tool, indicators.ema && styles.toolActive]}
        >
          <Text style={[styles.toolText, indicators.ema && { color: colors.text }]}>EMA 20</Text>
        </Pressable>
        <Pressable
          onPress={() => onToggle('bb')}
          accessibilityRole="button"
          accessibilityState={{ selected: indicators.bb }}
          style={[styles.tool, indicators.bb && styles.toolActive]}
        >
          <Text style={[styles.toolText, indicators.bb && { color: colors.text }]}>BOLL</Text>
        </Pressable>
        {momentum !== null ? (
          <Text style={[styles.momentum, { color: rising ? colors.up : colors.down }, numeric]}>
            {rising ? '↗' : '↘'} {Math.abs(momentum * 100).toFixed(3)}%
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 8, paddingVertical: 7, gap: 6,
    borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface,
  },
  timeframes: { flexDirection: 'row', gap: 2 },
  tf: { paddingHorizontal: 7, paddingVertical: 5, borderRadius: radius.sm },
  tfActive: { backgroundColor: colors.accentDim },
  tfText: { color: colors.muted, fontSize: 10, fontWeight: '900' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tool: {
    paddingHorizontal: 7, paddingVertical: 5, borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2,
  },
  toolActive: { borderColor: colors.accent },
  toolText: { color: colors.muted, fontSize: 9, fontWeight: '800' },
  momentum: { fontSize: 9, fontWeight: '800', marginLeft: 2 },
});
