import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { colors, radius, space } from '../theme';

export type Tone = 'accent' | 'up' | 'down' | 'push' | 'neutral';

const toneColor: Record<Tone, string> = {
  accent: colors.accent,
  up: colors.up,
  down: colors.down,
  push: colors.push,
  neutral: colors.text,
};
const toneBg: Record<Tone, string> = {
  accent: colors.accentDim,
  up: colors.upDim,
  down: colors.downDim,
  push: colors.pushDim,
  neutral: colors.surface2,
};

export function Chip({
  label, active, onPress, tone = 'accent',
}: {
  label: string;
  active?: boolean;
  onPress(): void;
  tone?: Tone;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: active ? toneColor[tone] : colors.border },
        active && { backgroundColor: toneBg[tone] },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.chipText, active && { color: toneColor[tone] }]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.pill, { backgroundColor: toneBg[tone] }]}>
      <Text style={[styles.pillText, { color: toneColor[tone] }]}>{label}</Text>
    </View>
  );
}

export function Button({
  label, onPress, tone = 'accent', disabled, loading,
}: {
  label: string;
  onPress(): void;
  tone?: Tone;
  disabled?: boolean;
  loading?: boolean;
}) {
  const bg = tone === 'accent' ? colors.accent : toneColor[tone];
  const fg = tone === 'up' ? colors.bg : tone === 'push' ? colors.bg : colors.bg;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: disabled ? colors.surface2 : bg },
        pressed && !disabled && { opacity: 0.82 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.bg} size="small" />
      ) : (
        <Text style={[styles.buttonText, { color: disabled ? colors.muted : fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {hint ? <Text style={styles.emptyHint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 54,
  },
  chipText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  pillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  button: {
    flex: 1, height: 54, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  sectionTitle: {
    color: colors.muted, fontSize: 11, fontWeight: '800',
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: space.sm,
  },
  empty: { padding: space.xl, alignItems: 'center' },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  emptyHint: { color: colors.muted, fontSize: 12, marginTop: space.xs, textAlign: 'center' },
});
