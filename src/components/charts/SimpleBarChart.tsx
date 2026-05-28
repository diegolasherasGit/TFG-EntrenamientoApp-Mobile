import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../../constants/theme';

export type BarDatum = { label: string; value: number };

type Props = {
  data: BarDatum[];
  color: string;
  theme: 'light' | 'dark';
  unit?: string;
  emptyMessage?: string;
  maxValue?: number;
};

export default function SimpleBarChart({
  data,
  color,
  theme,
  unit = '',
  emptyMessage = 'Sin datos todavía',
  maxValue,
}: Props) {
  const styles = getStyles(theme);
  const max = maxValue ?? Math.max(...data.map((d) => d.value), 1);

  if (!data.length) {
    return <Text style={styles.empty}>{emptyMessage}</Text>;
  }

  return (
    <View style={styles.container}>
      {data.map((item) => {
        const widthPct = max > 0 ? Math.max(4, (item.value / max) * 100) : 0;
        return (
          <View key={item.label} style={styles.row}>
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${widthPct}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.value}>
              {item.value}
              {unit}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    container: { gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: { width: 72, fontSize: 12, fontWeight: '600', color: Colors[theme].text },
    track: {
      flex: 1,
      height: 14,
      backgroundColor: Colors[theme].border,
      borderRadius: 7,
      overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: 7 },
    value: { width: 40, fontSize: 12, fontWeight: '700', color: Colors[theme].icon, textAlign: 'right' },
    empty: { fontSize: 14, color: Colors[theme].icon, textAlign: 'center', paddingVertical: 16 },
  });
