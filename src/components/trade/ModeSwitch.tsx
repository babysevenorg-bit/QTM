import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { MarketMode } from '../../lib/assets';
import { colors, radius } from '../../theme';

const ITEMS: Array<{ id: MarketMode; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = [
  { id: 'binary', label: 'BINARY', icon: 'flash' },
  { id: 'forex', label: 'FOREX', icon: 'trending-up' },
  { id: 'indices', label: 'INDICES', icon: 'bar-chart' },
];

export function ModeSwitch({ mode, onChange }: { mode: MarketMode; onChange(mode: MarketMode): void }) {
  return (
    <View style={styles.wrap}>
      {ITEMS.map((item) => {
        const active = mode === item.id;
        return (
          <Pressable
            key={item.id}
            onPress={() => onChange(item.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [styles.segment, pressed && { opacity: 0.8 }]}
          >
            {active ? (
              <LinearGradient
                colors={[colors.accentDim, colors.surface2]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              />
            ) : null}
            <Ionicons name={item.icon} size={14} color={active ? colors.accent : colors.muted} />
            <Text style={[styles.label, active && { color: colors.text }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: 3, gap: 3,
  },
  segment: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, height: 38, borderRadius: radius.sm,
  },
  label: { color: colors.muted, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
});
