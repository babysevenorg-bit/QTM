import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.row}>
      <View style={styles.mark}>
        <Text style={styles.markText}>q</Text>
      </View>
      {!compact && (
        <View>
          <Text style={styles.word}>qtm</Text>
          {!compact && <Text style={styles.caption}>QUANTAM TRADE DYNAMICS</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
  },
  markText: { color: colors.bg, fontSize: 21, fontWeight: '900', lineHeight: 24 },
  word: { color: colors.text, fontSize: 19, fontWeight: '900', letterSpacing: 0.5, lineHeight: 21 },
  caption: { color: colors.muted, fontSize: 8, fontWeight: '700', letterSpacing: 1.1, marginTop: 2 },
});
